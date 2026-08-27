// Archivo: src/routes/reservaRoutes.js
const express = require('express');
const router = express.Router();
const reservaController = require('../controllers/reservaController');

// Importamos el middleware que ya creamos en la PARTE 6
const validarEstudiante = require('../middlewares/validarEstudiante');

// Ruta POST protegida por el validador de ID
router.post('/', validarEstudiante, reservaController.crearReserva);
router.get('/estudiante/:id_estudiante', validarEstudiante, reservaController.listarPorEstudiante);

router.put('/:id_reserva/cancelar', reservaController.cancelarReserva);

// GET /api/reservas/admin (Trae todo para el panel de control)
router.get('/admin', reservaController.listarParaAdmin);
// PUT /api/reservas/RES-001/aprobar
router.put('/:id_reserva/aprobar', reservaController.aprobarReserva);
// PUT /api/reservas/RES-001/devolver
router.put('/:id_reserva/devolver', reservaController.devolverReserva);

module.exports = router;