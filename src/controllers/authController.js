// Archivo: src/controllers/authController.js
const Administrador = require('../models/adminModel');

const authController = {
    loginAdmin: async (req, res) => {
        try {
            // Los datos ya vienen validados y limpios gracias a nuestro middleware
            const { id_admin, contrasenia } = req.body;

            const admin = await Administrador.obtenerPorId(id_admin);

            // Verificamos si existe y si la contraseña coincide
            // (Nota: En un entorno real de producción, aquí usaríamos bcrypt.compare)
            if (!admin || admin.contrasenia !== contrasenia) {
                return res.status(401).json({ error: 'Credenciales incorrectas. Verifique su ID y contraseña.' });
            }

            // Si es exitoso, enviamos confirmación
            res.status(200).json({ 
                mensaje: 'Inicio de sesión exitoso',
                id_admin: admin.id_admin 
            });
        } catch (error) {
            res.status(500).json({ error: 'Error interno del servidor durante el inicio de sesión.' });
        }
    }
};

module.exports = authController;