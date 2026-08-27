// Archivo: src/controllers/libroController.js
const Libro = require('../models/libroModel');

// Función auxiliar para formatear el ID (Ej: 1 -> "L-0001")
const formatearLibro = (libro) => ({
    ...libro,
    id_libro_visual: `L-${libro.id_libro.toString().padStart(4, '0')}`
});

const libroController = {
    // GET: Obtener todos los libros
    listarLibros: async (req, res) => {
        try {
            const libros = await Libro.obtenerTodos();
            const librosFormateados = libros.map(formatearLibro);
            res.status(200).json(librosFormateados);
        } catch (error) {
            res.status(500).json({ error: 'Error al obtener los libros', detalle: error.message });
        }
    },

    // GET: Obtener un libro por ID
    obtenerLibro: async (req, res) => {
        try {
            const id = req.params.id;
            const libro = await Libro.obtenerPorId(id);
            if (!libro) return res.status(404).json({ error: 'Libro no encontrado' });
            
            res.status(200).json(formatearLibro(libro));
        } catch (error) {
            res.status(500).json({ error: 'Error al buscar el libro', detalle: error.message });
        }
    },

    // POST: Agregar un libro
    agregarLibro: async (req, res) => {
        try {
            // El controlador extrae los datos del cuerpo de la petición (req.body)
            const nuevoId = await Libro.crear(req.body);
            res.status(201).json({ 
                mensaje: 'Libro agregado con éxito', 
                id_libro_visual: `L-${nuevoId.toString().padStart(4, '0')}` 
            });
        } catch (error) {
            res.status(500).json({ error: 'Error al crear el libro', detalle: error.message });
        }
    },

    // PUT: Sumar stock a un libro
    agregarStock: async (req, res) => {
        try {
            const id = req.params.id;
            const { cantidad } = req.body; // Cuántas copias se van a sumar
            
            const filasAfectadas = await Libro.actualizarStock(id, cantidad);
            if (filasAfectadas === 0) return res.status(404).json({ error: 'Libro no encontrado' });

            res.status(200).json({ mensaje: `Se agregaron ${cantidad} copias al stock exitosamente` });
        } catch (error) {
            res.status(500).json({ error: 'Error al actualizar el stock', detalle: error.message });
        }
    },

    // DELETE: Eliminar un libro
    eliminarLibro: async (req, res) => {
        try {
            const id = req.params.id;
            const filasAfectadas = await Libro.eliminar(id);
            if (filasAfectadas === 0) return res.status(404).json({ error: 'Libro no encontrado' });

            res.status(200).json({ mensaje: 'Libro eliminado exitosamente' });
        } catch (error) {
            res.status(500).json({ error: 'Error al eliminar el libro', detalle: error.message });
        }
    }
};

module.exports = libroController;