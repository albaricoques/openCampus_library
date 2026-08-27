// Archivo: src/models/libroModel.js
const pool = require('../config/db');

const Libro = {
    // Obtener todos los libros (Para la pantalla principal y admin)
    obtenerTodos: async () => {
        const [rows] = await pool.query('SELECT * FROM libros');
        return rows;
    },

    // Obtener un libro específico por su ID
    obtenerPorId: async (id_libro) => {
        const [rows] = await pool.query('SELECT * FROM libros WHERE id_libro = ?', [id_libro]);
        return rows[0]; // Retorna el primer elemento (o undefined si no existe)
    },

    // Crear un nuevo libro (Para el RF-21)
    crear: async (datosLibro) => {
        const { titulo, categoria, fecha_publicacion, numero_paginas, sinopsis, stock } = datosLibro;
        const [result] = await pool.query(
            'INSERT INTO libros (titulo, categoria, fecha_publicacion, numero_paginas, sinopsis, stock) VALUES (?, ?, ?, ?, ?, ?)',
            [titulo, categoria, fecha_publicacion, numero_paginas, sinopsis, stock]
        );
        return result.insertId; // Retorna el ID autogenerado
    },

    // Actualizar el stock (Para el RF-24)
    actualizarStock: async (id_libro, cantidadAñadir) => {
        const [result] = await pool.query(
            'UPDATE libros SET stock = stock + ? WHERE id_libro = ?',
            [cantidadAñadir, id_libro]
        );
        return result.affectedRows;
    },

    // Eliminar un libro (Para el RF-24)
    eliminar: async (id_libro) => {
        const [result] = await pool.query('DELETE FROM libros WHERE id_libro = ?', [id_libro]);
        return result.affectedRows;
    }
};

module.exports = Libro;