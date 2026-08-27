const express = require('express');
const router = express.Router();
const libroController = require('../controllers/libroController');

// IMPORTAMOS EL MIDDLEWARE
const validarDatosLibro = require('../middlewares/validarLibro');

// Aplicamos el middleware SOLO a la ruta POST pasándolo como segundo argumento
router.get('/', libroController.listarLibros);
router.get('/:id', libroController.obtenerLibro);
router.post('/', validarDatosLibro, libroController.agregarLibro); // <- ¡Middleware en acción!
router.put('/:id/stock', libroController.agregarStock);
router.delete('/:id', libroController.eliminarLibro);

module.exports = router;