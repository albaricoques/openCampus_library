const Reserva = require('../models/reservaModel');

const reservaController = {
    crearReserva: async (req, res) => {
        try {
            const { id_libro, id_estudiante } = req.body;
            
            // Llamamos a nuestro modelo transaccional
            const idReserva = await Reserva.crear(id_libro, id_estudiante);
            
            // Si es exitoso, enviamos el mensaje exacto que pide el modal de Figma
            res.status(201).json({ 
                mensaje: 'Solicitud de reserva enviada.', 
                id_reserva: idReserva 
            });
        } catch (error) {
            // Si el stock falló o hubo un problema, enviamos error 400
            res.status(400).json({ error: error.message });
        }
    },
    // ... código anterior de crearReserva ...
    listarPorEstudiante: async (req, res) => {
        try {
            // El middleware ya validó que el req.params.id_estudiante es seguro
            const reservas = await Reserva.obtenerPorEstudiante(req.params.id_estudiante);
            res.status(200).json(reservas);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    cancelarReserva: async (req, res) => {
        try {
            await Reserva.cancelar(req.params.id_reserva);
            res.status(200).json({ mensaje: 'Reserva cancelada exitosamente. Se ha devuelto el stock.' });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    },

    listarParaAdmin: async (req, res) => {
        try {
            const reservas = await Reserva.obtenerTodasAdmin();
            res.status(200).json(reservas);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    aprobarReserva: async (req, res) => {
        try {
            await Reserva.aprobar(req.params.id_reserva);
            res.status(200).json({ mensaje: 'Reserva aprobada. Tienen 30 días para la devolución.' });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    devolverReserva: async (req, res) => {
        try {
            await Reserva.devolver(req.params.id_reserva);
            res.status(200).json({ mensaje: 'Libro devuelto exitosamente. Stock actualizado.' });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }
};

module.exports = reservaController;