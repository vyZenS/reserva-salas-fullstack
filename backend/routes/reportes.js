const express = require('express');
const router = express.Router();
const db = require('../config/db'); 

router.get('/dashboard-stats', async (req, res) => {
    console.log("📊 Generando reportes...");

    try {
        // 1. Total Reservas (Esta estaba bien)
        const [totalRes] = await db.query('SELECT COUNT(*) as total FROM reserva');
        
        // 2. Ocupación Salas (Esta estaba bien, revisé y 'nombre_sala' sí existe en tu tabla sala)
        const [salasStats] = await db.query(`
            SELECT s.nombre_sala, COUNT(r.id) as total_reservas 
            FROM sala s 
            LEFT JOIN reserva r ON s.id_sala = r.id_sala 
            GROUP BY s.id_sala, s.nombre_sala
            ORDER BY total_reservas DESC
        `);

        // 3. Usuarios Activos (🔴 AQUÍ ESTABA EL ERROR)
        // Corregido: Usamos 'rut_usuario' y concatenamos nombre + apellido para que se vea bonito
        const [usersStats] = await db.query(`
            SELECT 
                CONCAT(u.nombre_usuario, ' ', u.apellido1) as nombre, 
                COUNT(r.id) as reservas_creadas
            FROM usuario u
            JOIN reserva r ON u.rut_usuario = r.rut_usuario
            GROUP BY u.rut_usuario, u.nombre_usuario, u.apellido1
            ORDER BY reservas_creadas DESC
            LIMIT 5
        `);

        // 4. Estados (Esta estaba bien)
        const [estadoStats] = await db.query(`
            SELECT estado, COUNT(*) as cantidad 
            FROM reserva 
            GROUP BY estado
        `);

        res.json({
            total: totalRes[0].total,
            salas: salasStats,
            usuarios: usersStats,
            estados: estadoStats
        });

    } catch (error) {
        console.error("❌ ERROR EN REPORTES:", error); // Esto te mostrará el error real en la terminal
        res.status(500).json({ error: 'Error al generar reportes' });
    }
});

module.exports = router;