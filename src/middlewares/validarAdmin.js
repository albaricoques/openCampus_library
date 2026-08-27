// Archivo: src/middlewares/validarAdmin.js

const validarLoginAdmin = (req, res, next) => {
    const { id_admin, contrasenia } = req.body;
    
    // Expresión regular: Debe empezar con "AD" seguido de exactamente 8 números
    const regex = /^AD\d{8}$/;

    if (!id_admin || !regex.test(id_admin)) {
        return res.status(400).json({ 
            error: 'ID de administrador inválido. Debe tener el formato AD12345678 (AD + DNI).' 
        });
    }

    if (!contrasenia || contrasenia.trim() === '') {
        return res.status(400).json({ error: 'La contraseña es obligatoria.' });
    }

    next();
};

module.exports = validarLoginAdmin;