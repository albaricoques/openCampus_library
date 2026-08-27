// Archivo: src/middlewares/validarLibro.js

const validarDatosLibro = (req, res, next) => {
    const { titulo, categoria, fecha_publicacion, numero_paginas, sinopsis, stock } = req.body;

    // Validar que ningún campo esencial esté vacío
    if (!titulo || !categoria || !fecha_publicacion || !numero_paginas || !sinopsis || stock === undefined) {
        return res.status(400).json({ error: 'Todos los campos del libro son obligatorios.' });
    }

    // Validar categorías permitidas según los requerimientos
    const categoriasPermitidas = ['Marketing', 'Programación', 'Negocios', 'Diseño', 'Administración', 'Ingeniería', 'Idiomas'];
    if (!categoriasPermitidas.includes(categoria)) {
        return res.status(400).json({ error: 'La categoría ingresada no es válida.' });
    }

    // Validar lógica del stock
    if (typeof stock !== 'number' || stock < 0) {
        return res.status(400).json({ error: 'El stock debe ser un número mayor o igual a cero.' });
    }

    next();
};

module.exports = validarDatosLibro;