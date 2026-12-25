const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Ajusta la ruta a tu conexión DB

// 1. OBTENER FAVORITOS DE UN USUARIO
router.get('/:rut', async (req, res) => {
    const { rut } = req.params;
    try {
        const [rows] = await db.query('SELECT id_sala FROM favoritos WHERE rut_usuario = ?', [rut]);
        // Devolvemos solo un array de IDs: [1, 5, 8]
        const ids = rows.map(r => r.id_sala);
        res.json(ids);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener favoritos' });
    }
});

// 2. TOGGLE (AGREGAR O QUITAR)
router.post('/', async (req, res) => {
    const { rut_usuario, id_sala } = req.body;
    try {
        // Verificar si ya existe
        const [existe] = await db.query(
            'SELECT id FROM favoritos WHERE rut_usuario = ? AND id_sala = ?', 
            [rut_usuario, id_sala]
        );

        if (existe.length > 0) {
            // Si existe, BORRAR (Quitar de favoritos)
            await db.query('DELETE FROM favoritos WHERE id = ?', [existe[0].id]);
            res.json({ action: 'removed', success: true });
        } else {
            // Si no existe, CREAR (Agregar a favoritos)
            await db.query('INSERT INTO favoritos (rut_usuario, id_sala) VALUES (?, ?)', [rut_usuario, id_sala]);
            res.json({ action: 'added', success: true });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al modificar favoritos' });
    }
});

module.exports = router;