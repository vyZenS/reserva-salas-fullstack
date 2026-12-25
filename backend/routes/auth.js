const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { validateEmailDomain } = require('../utils/domainValidator');

// Registrar usuario
router.post('/registro', async (req, res) => {
    const { rut, nombre, email, password, rol } = req.body;

    // Validar dominio del correo
    if (!validateEmailDomain(email)) {
        console.warn(`El correo ${email} no tiene un dominio permitido.`, email);
        return res.status(400).json({
            error: 'Dominio no permitido. Por favor, intenta con otro correo institucional.'
        })
    }

    const rolesDB = { 'admin': 1, 'estudiante': 2, 'profesor': 3, 'personal': 4 };
    const id_tipo = rolesDB[rol] || 2;
    const nombresArr = nombre.split(' ');
    const nombre_usuario = nombresArr[0] || nombre;
    const apellido1 = nombresArr[1] || '';
    const apellido2 = nombresArr[2] || '';

    try {
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        const query = `
            INSERT INTO usuario (rut_usuario, nombre_usuario, apellido1, apellido2, correo, contrasena, id_tipo)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.query(query, [rut, nombre_usuario, apellido1, apellido2, email, passwordHash, id_tipo]);
        res.status(201).json({ message: 'Usuario registrado exitosamente' });
    } catch (err) {
        console.error('Error al registrar usuario:', err);
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Ese RUT o correo ya está registrado.' });
        }
        res.status(500).json({ error: 'Error al registrar el usuario.' });
    }
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!validateEmailDomain(email)) {
        return res.status(400).json({
            error: 'Dominio no permitido. Por favor, intenta con otro correo institucional.'
        })
    }

    try {
        // Buscar usuario por correo
        const [results] = await db.query('SELECT * FROM usuario WHERE correo = ?', [email]);

        // validar si el usuario existe
        if (results.length === 0) {
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        const usuario = results[0];

        // comparar contraseña con el hash almacenado en la base de datos
        const passwordMatch = await bcrypt.compare(password, usuario.contrasena);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        // Mapear el rol a un texto legible
        const rolesMap = { 1: 'admin', 2: 'estudiante', 3: 'profesor', 4: 'personal' };
        const rolTexto = rolesMap[usuario.id_tipo] || 'usuario';

        // Enviar datos de usuario sin contraseña
        res.json({
            message: 'Login exitoso',
            usuario: {
                rut: usuario.rut_usuario,
                nombre: `${usuario.nombre_usuario} ${usuario.apellido1}`,
                email: usuario.correo,
                rol: rolTexto
            }
        });
    } catch (err) {
        console.error('Error en login:', err);
        res.status(500).json({ error: 'Error del servidor' });
    }
});

router.put('/usuarios/:rut', async (req, res) => {
    const { rut } = req.params;
    const { foto_perfil, nombre } = req.body;

    try {
        let nombre_usuario = '';
        let apellido1 = '';
        
        if (nombre) {
            const nombresArr = nombre.split(' ');
            nombre_usuario = nombresArr[0];
            apellido1 = nombresArr.slice(1).join(' ');
        }

        await db.query(
            `UPDATE usuario 
             SET foto_perfil = ?, nombre_usuario = ?, apellido1 = ? 
             WHERE rut_usuario = ?`,
            [foto_perfil, nombre_usuario, apellido1, rut]
        );

        res.json({ message: 'Perfil actualizado correctamente' });
    } catch (error) {
        console.error('Error actualizando perfil:', error);
        res.status(500).json({ error: 'Error al actualizar perfil' });
    }
});
module.exports = router;