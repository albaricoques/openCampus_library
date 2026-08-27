// Archivo: src/models/adminModel.js
const pool = require('../config/db');

const Administrador = {
    // Busca un administrador por su ID en la base de datos
    obtenerPorId: async (id_admin) => {
        const [rows] = await pool.query('SELECT * FROM administradores WHERE id_admin = ?', [id_admin]);
        return rows[0]; // Retorna el admin o undefined si no existe
    }
};

module.exports = Administrador;