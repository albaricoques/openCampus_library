// src/config/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

// Creamos un pool de conexiones utilizando las variables de entorno
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10, // Permite hasta 10 conexiones simultáneas
    queueLimit: 0
});

// Comprobación inicial para asegurar que la conexión funciona
pool.getConnection()
    .then(connection => {
        console.log('✅ Conexión a la base de datos establecida exitosamente.');
        connection.release(); // Liberamos la conexión de vuelta al pool
    })
    .catch(err => {
        console.error('❌ Error al conectar con la base de datos:', err.message);
    });

module.exports = pool;