const validarIdEstudiante = (req, res, next) => {
    // Usamos el encadenamiento opcional (?.) para evitar el "TypeError" en peticiones GET
    const id_estudiante = req.body?.id_estudiante || req.params?.id_estudiante;

    // Expresión regular: Debe empezar con "OC" seguido de exactamente 8 números
    const regex = /^OC\d{8}$/;

    if (!id_estudiante) {
        return res.status(400).json({ error: 'El ID de estudiante es obligatorio para esta acción.' });
    }

    if (!regex.test(id_estudiante)) {
        return res.status(400).json({ 
            error: 'Formato inválido. El ID debe tener el formato OC12345678 (OC + DNI).' 
        });
    }

    // Si todo está correcto, permite que la petición continúe hacia el controlador
    next();
};

module.exports = validarIdEstudiante;