const express = require('express');
const router = express.Router();
const db = require('../config/db');

// RF-004: Obtener todas las salas
router.get('/', async (req, res) => {
    try {
        const [results] = await db.query('SELECT * FROM sala');
        res.json(results);
    } catch (err) {
        console.error('Error al obtener salas:', err);
        res.status(500).json({ error: err.message });
    }
});

// --- RUTAS DE SALAS ADMIN ---
// RF-005: Crear nueva sala
router.post('/', async (req, res) => {
    const { nombre_sala, capacidad, ubicacion, equipamiento, foto_url } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO sala (nombre_sala, capacidad, ubicacion, equipamiento, foto_url, id_estado) VALUES (?, ?, ?, ?, ?, 1)',
            [nombre_sala, capacidad, ubicacion, equipamiento, foto_url]
        );
        res.json({ message: 'Sala creada exitosamente', id: result.insertId });
    } catch (error) {
        console.error('Error creando sala:', error);
        res.status(500).json({ error: 'Error al crear la sala' });
    }
});

// Actualizar la sala existente
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre_sala, capacidad, ubicacion, equipamiento, foto_url } = req.body;
    try {
        const [result] = await db.query(
            'UPDATE sala SET nombre_sala=?, capacidad=?, ubicacion=?, equipamiento=?, foto_url=? WHERE id_sala=?',
            [nombre_sala, capacidad, ubicacion, equipamiento, foto_url, id]
        );
        res.json({ message: 'Sala actualizada' });
    } catch (error) {
        console.error('Error actualizando sala:', error);
        res.status(500).json({ error: 'Error al actualizar la sala' });
    }
});

// Eliminar sala (WARNING)
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Primero eliminamos reservas asociadas
        await db.query('DELETE FROM reserva WHERE id_sala = ?', [id]);
        // Luego eliminamos la sala
        const [result] = await db.query('DELETE FROM sala WHERE id_sala = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Sala no encontrada' });
        }

        res.json({ message: 'Sala eliminada' });
    } catch (error) {
        console.error('Error eliminando sala:', error);
        res.status(500).json({ error: 'Error al eliminar la sala' });
    }
});

module.exports = router;

