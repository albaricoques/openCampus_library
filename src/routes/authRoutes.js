// Archivo: src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Importamos el validador que creamos en la PARTE 6
const validarAdmin = require('../middlewares/validarAdmin');

// POST /api/auth/login
// El middleware protegerá la ruta antes de que llegue al controlador
router.post('/login', validarAdmin, authController.loginAdmin);

module.exports = router;