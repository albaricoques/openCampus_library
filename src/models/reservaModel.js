const pool = require('../config/db');

const Reserva = {
    crear: async (id_libro, id_estudiante) => {
        // Solicitamos una conexión dedicada del pool para manejar la transacción
        const connection = await pool.getConnection();
        
        try {
            // Iniciamos la transacción (Criterio de Sobresaliente)
            await connection.beginTransaction();

            // 0. Evitar que el mismo estudiante reserve el mismo libro dos veces
            //    mientras ya tenga una solicitud PENDIENTE o ACTIVA de ese libro.
            //    Usamos FOR UPDATE para bloquear esas filas y evitar dobles clics
            //    o peticiones simultáneas que generen duplicados (condición de carrera).
            const [reservasExistentes] = await connection.query(
                `SELECT id_reserva FROM reservas 
                 WHERE id_libro = ? AND id_estudiante = ? AND estado IN ('PENDIENTE', 'ACTIVA') 
                 FOR UPDATE`,
                [id_libro, id_estudiante]
            );
            if (reservasExistentes.length > 0) {
                throw new Error('Ya tienes una reserva pendiente o activa para este libro.');
            }

            // 1. Verificar stock actual usando bloqueo "FOR UPDATE" (Control de concurrencia)
            const [libros] = await connection.query('SELECT stock FROM libros WHERE id_libro = ? FOR UPDATE', [id_libro]);
            if (libros.length === 0 || libros[0].stock <= 0) {
                throw new Error('El libro no tiene stock disponible en este momento.');
            }

            // 2. Generar el id_reserva autogenerativo (Formato: RES-001)
            const [rows] = await connection.query("SELECT id_reserva FROM reservas ORDER BY id_reserva DESC LIMIT 1");
            let nuevoNum = 1;
            if (rows.length > 0) {
                // Extrae el número del último ID (ej. de "RES-005" saca el "005") y le suma 1
                nuevoNum = parseInt(rows[0].id_reserva.split('-')[1]) + 1;
            }
            const nuevoId = `RES-${nuevoNum.toString().padStart(3, '0')}`;

            // 3. Insertar la reserva (Estado inicial: PENDIENTE)
            await connection.query(
                'INSERT INTO reservas (id_reserva, id_libro, id_estudiante, estado) VALUES (?, ?, ?, ?)',
                [nuevoId, id_libro, id_estudiante, 'PENDIENTE']
            );

            // 4. Restar 1 al stock temporalmente
            await connection.query(
                'UPDATE libros SET stock = stock - 1 WHERE id_libro = ?',
                [id_libro]
            );

            // Si llegamos hasta aquí, confirmamos todos los cambios en la BD
            await connection.commit();
            return nuevoId;
        } catch (error) {
            // Si hay CUALQUIER error, revertimos todo para evitar inconsistencias
            await connection.rollback();
            throw error;
        } finally {
            // Siempre debemos devolver la conexión al pool
            connection.release();
        }
        
    },
    // Obtener las reservas de un estudiante (Solo Pendientes y Activas)
    obtenerPorEstudiante: async (id_estudiante) => {
        // Usamos un JOIN para traer el nombre del libro desde la otra tabla
        const query = `
            SELECT r.id_reserva, l.titulo AS nombre_libro, r.id_estudiante, 
                   r.fecha_reserva, r.fecha_devolucion, r.estado 
            FROM reservas r 
            JOIN libros l ON r.id_libro = l.id_libro 
            WHERE r.id_estudiante = ? AND r.estado IN ('PENDIENTE', 'ACTIVA')
            ORDER BY r.id_reserva DESC
        `;
        const [rows] = await pool.query(query, [id_estudiante]);
        return rows;
    },

    // Cancelar una reserva pendiente (Transacción requerida para devolver el stock)
    cancelar: async (id_reserva) => {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // 1. Verificar que la reserva exista y esté pendiente
            const [reservas] = await connection.query('SELECT id_libro, estado FROM reservas WHERE id_reserva = ? FOR UPDATE', [id_reserva]);
            
            if (reservas.length === 0 || reservas[0].estado !== 'PENDIENTE') {
                throw new Error('La reserva no se puede cancelar porque ya está activa o no existe.');
            }

            const id_libro = reservas[0].id_libro;

            // 2. Cambiar estado a CANCELADA
            await connection.query('UPDATE reservas SET estado = ? WHERE id_reserva = ?', ['CANCELADA', id_reserva]);

            // 3. Devolver el stock al libro (+1)
            await connection.query('UPDATE libros SET stock = stock + 1 WHERE id_libro = ?', [id_libro]);

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    // Obtener TODAS las reservas activas y pendientes para el Admin
    obtenerTodasAdmin: async () => {
        const query = `
            SELECT r.id_reserva, l.id_libro, l.titulo AS nombre_libro, r.id_estudiante, 
                   r.fecha_reserva, r.fecha_devolucion, r.estado 
            FROM reservas r 
            JOIN libros l ON r.id_libro = l.id_libro 
            WHERE r.estado IN ('PENDIENTE', 'ACTIVA')
            ORDER BY r.id_reserva DESC
        `;
        const [rows] = await pool.query(query);
        return rows;
    },

    // RF-20: Aprobar reserva (Calcula 30 días automáticamente)
    aprobar: async (id_reserva) => {
        const fechaHoy = new Date();
        const fechaDev = new Date(fechaHoy);
        fechaDev.setDate(fechaDev.getDate() + 30); // Sumamos exactamente 30 días

        // Formato YYYY-MM-DD para MySQL
        const hoyStr = fechaHoy.toISOString().split('T')[0];
        const devStr = fechaDev.toISOString().split('T')[0];

        const [result] = await pool.query(
            "UPDATE reservas SET estado = 'ACTIVA', fecha_reserva = ?, fecha_devolucion = ? WHERE id_reserva = ? AND estado = 'PENDIENTE'",
            [hoyStr, devStr, id_reserva]
        );
        if (result.affectedRows === 0) throw new Error('Reserva no encontrada o ya está activa.');
    },

    // RF-20: Devolución de libro (Transacción para devolver el stock)
    devolver: async (id_reserva) => {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            
            // Verificamos libro asociado
            const [reservas] = await connection.query("SELECT id_libro FROM reservas WHERE id_reserva = ? AND estado = 'ACTIVA' FOR UPDATE", [id_reserva]);
            if (reservas.length === 0) throw new Error('La reserva no está activa.');

            // Cambiamos estado
            await connection.query("UPDATE reservas SET estado = 'DEVUELTA' WHERE id_reserva = ?", [id_reserva]);
            // Devolvemos el stock (+1)
            await connection.query("UPDATE libros SET stock = stock + 1 WHERE id_libro = ?", [reservas[0].id_libro]);

            await connection.commit();
        } catch (error) {
            await connection.rollback(); throw error;
        } finally {
            connection.release();
        }
    }
};

module.exports = Reserva;