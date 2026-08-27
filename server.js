// Archivo: server.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
require('./src/config/db'); // Mantiene viva la conexión a la BD

const app = express();
const PORT = process.env.PORT || 3000;

// Importar rutas
const libroRoutes = require('./src/routes/libroRoutes');
const reservaRoutes = require('./src/routes/reservaRoutes');
const authRoutes = require('./src/routes/authRoutes');

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Usar rutas
app.use('/api/libros', libroRoutes); // Todo lo relacionado a libros empieza con /api/libros
app.use('/api/reservas', reservaRoutes);
app.use('/api/auth', authRoutes);

// Arranque del servidor
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});