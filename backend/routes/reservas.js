const express = require('express');
const router = express.Router();
const moment = require('moment');
const db = require('../config/db');
const {
    sendConfirmationEmail,
    sendModificationEmail,
    sendCancellationEmail,
    sendRememberEmail,
    sendReminderEmail
} = require('../utils/mailer');

// Obtener todas las reservas
router.get('/', async (req, res) => {
    try {
        const [results] = await db.query('SELECT * FROM reserva');
        res.json(results);
    } catch (error) {
        console.error('Error obteniendo reservas:', error);
        res.status(500).json({ error: error.message });
    }
});

// Crear una nueva reserva (FUSIONADO: Tu lógica de estados + Sus correos)
router.post('/', async (req, res) => {
    // 1. Recibir todos tus campos, incluyendo 'estado' y 'motivo'
    const { id_sala, fecha, hora_inicio, hora_fin, rut_usuario, motivo, estado } = req.body;
    
    const fecha_format = moment(fecha).format('YYYY-MM-DD');
    const rutParaUsar = rut_usuario || 11111111;

    // --- BLOQUE DE VALIDACIONES DE TU LÓGICA ---
    const inicio = moment(`${fecha}T${hora_inicio}`);
    const fin = moment(`${fecha}T${hora_fin}`);
    const ahora = moment();

    const horaInicioObj = moment(hora_inicio, 'HH:mm');
    const horaFinObj = moment(hora_fin, 'HH:mm');

    if (horaInicioObj.hour() < 7 || (horaFinObj.hour() > 23 || (horaFinObj.hour() === 23 && horaFinObj.minute() > 0))) {
        return res.status(400).json({ error: 'Horario permitido: 07:00 a 23:00' });
    }
    if (fin.diff(inicio, 'hours', true) > 4) {
        return res.status(400).json({ error: 'No se pueden crear reservas por más de 4 horas continuas' });
    }
    if (inicio.diff(ahora, 'minutes') < 60) {
        return res.status(400).json({ error: 'Reserva con mínimo una hora de anticipación.' });
    }
    // ------------------------------------------

    try {
        // 2. INSERT CON TU LÓGICA DE ESTADOS
        const [result] = await db.query(
            'INSERT INTO reserva (rut_usuario, id_sala, fecha, hora_inicio, hora_fin, motivo, estado) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
                rutParaUsar, 
                id_sala, 
                fecha_format, 
                hora_inicio, 
                hora_fin, 
                motivo || 'Sin motivo', 
                estado || 'Confirmada' // <--- TU MEJORA: Permite 'Bloqueada'
            ]
        );

        const idReserva = result.insertId;

        // 3. ENVIAR CORREO
        // Solo enviamos correo si NO es un bloqueo administrativo
        if (estado !== 'Bloqueada') {
            try {
                // Obtener datos para el correo
                const [datos] = await db.query(`
                    SELECT u.correo, u.nombre_usuario, s.nombre_sala 
                    FROM usuario u, sala s 
                    WHERE u.rut_usuario = ? AND s.id_sala = ?`, 
                    [rutParaUsar, id_sala]
                );
                
                if (datos.length > 0) {
                    await sendConfirmationEmail(datos[0].correo, {
                        nombre_usuario: datos[0].nombre_usuario,
                        nombre_sala: datos[0].nombre_sala,
                        fecha: fecha_format,
                        hora_inicio,
                        hora_fin,
                        id_reserva: idReserva
                    });
                }
            } catch (mailError) {
                console.error("⚠️ Reserva creada, pero falló el correo:", mailError);
            }
        }

        res.json({ success: true, id: idReserva });

    } catch (error) {
        console.error('Error creando reserva:', error);
        if (error.sqlState === '45000') {
            return res.status(409).json({ error: error.sqlMessage }); // Tu Trigger
        }
        res.status(500).json({ error: error.message });
    }
});

// Actualizar reserva 
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { fecha, hora_inicio, hora_fin, id_sala, motivo, estado, rut_usuario } = req.body;
    const fechaFormateada = moment(fecha).format('YYYY-MM-DD');
    // Bloque de validación
    const inicio = moment(`${fecha}T${hora_inicio}`);
    const fin = moment(`${fecha}T${hora_fin}`);
    const ahora = moment();

    const horaInicio = moment(hora_inicio, 'HH:mm');
    const horaFin = moment(hora_fin, 'HH:mm');

    if (horaInicio.hour() < 7 || horaFin.hour() > 23 && horaFin.minute() > 0) {
        return res.status(400).json({ error: 'Horario permitido: 07:00 a 23:00 hrs' });
    }
    if (fin.diff(inicio, 'hours', true) > 4) {
        return res.status(400).json({ error: 'No se pueden crear reservas por más de 4 horas continuas' });
    }
    if (inicio.diff(ahora, 'minutes') < 60) {
        return res.status(400).json({ error: 'Reserva con mínimo una hora de anticipación.' });
    }
    if (inicio.diff(ahora, 'days') > 7) {
        return res.status(400).json({ error: 'Reserva máxima con una semana de anticipación.' });
    }
    if (fin.isSameOrBefore(inicio)) {
        return res.status(400).json({ error: 'La hora de fin debe ser posterior a la de inicio.' });
    }

    // --- LÓGICA DE SEGURIDAD 
    try {
        const [infoReserva] = await db.query('SELECT rut_usuario FROM reserva WHERE id = ?', [id]);
        if (infoReserva.length > 0) {
            const [solicitante] = await db.query('SELECT id_tipo FROM usuario WHERE rut_usuario = ?', [rut_usuario]);
            const esAdmin = solicitante.length > 0 && solicitante[0].id_tipo === 1;

            if (String(infoReserva[0].rut_usuario) !== String(rut_usuario) && !esAdmin) {
                return res.status(403).json({ error: 'No puedes editar una reserva que no es tuya.' });
            }
        }
        
        // UPDATE
        const [result] = await db.query(
            'UPDATE reserva SET fecha = ?, hora_inicio = ?, hora_fin = ?, id_sala = ?, motivo = ?, estado = ? WHERE id = ?',
            [fechaFormateada, hora_inicio, hora_fin, id_sala, motivo, estado || 'Confirmada', id]
        );

        if (result.affectedRows === 0) return res.status(404).json({ error: 'Reserva no encontrada' });
        const [reservaRows] = await db.query(`
        SELECT r.rut_usuario, u.correo, u.nombre_usuario, u.apellido1, u.apellido2, s.nombre_sala 
        FROM reserva r
        JOIN usuario u ON r.rut_usuario = u.rut_usuario
        JOIN sala s ON r.id_sala = s.id_sala
        WHERE r.id = ?
        `, [id]);
        // CORREO DE MODIFICACIÓN (Lógica de ellos)
        if (estado !== 'Bloqueada') {
            if (reservaRows.length > 0) {
                const data = reservaRows[0];
                sendModificationEmail(data.correo, {
                    nombre_usuario: `${data.nombre_usuario} ${data.apellido1} ${data.apellido2}`,
                    nombre_sala: data.nombre_sala,
                    fecha: fechaFormateada,
                    hora_inicio: hora_inicio,
                    hora_fin: hora_fin
                }).catch(e => console.error("Error email modificacion:", e));
            }
        }

        res.json({ success: true, id: parseInt(id) });

    } catch (error) {
        console.error('Error actualizando:', error);
        res.status(500).json({ error: error.message });
    }
});

// Eliminar/Cancelar reserva (FUSIONADO)
router.delete('/:id', async (req, res) => {
    console.log("a");
    const { id } = req.params;
    const { rut_solicitante } = req.body; // <--- TU VALIDACIÓN DE SEGURIDAD

    try {
        // 1. Validar Permisos (Tu lógica robusta)
        const [reservas] = await db.query('SELECT rut_usuario, id_sala, fecha FROM reserva WHERE id = ?', [id]);
        if (reservas.length === 0) return res.status(404).json({ error: 'Reserva no encontrada' });
        
        const reserva = reservas[0];
        const [usuarios] = await db.query('SELECT id_tipo, correo, nombre_usuario FROM usuario WHERE rut_usuario = ?', [rut_solicitante]);
        const esAdmin = usuarios.length > 0 && usuarios[0].id_tipo === 1;
        const esDueno = String(reserva.rut_usuario) === String(rut_solicitante);

        if (!esDueno && !esAdmin) {
            return res.status(403).json({ error: 'No tienes permiso para eliminar esta reserva.' });
        }
        const [reservaRows] = await db.query(`
        SELECT r.fecha, r.hora_inicio, r.hora_fin, u.correo, u.nombre_usuario, u.apellido1, u.apellido2, s.nombre_sala 
        FROM reserva r
        JOIN usuario u ON r.rut_usuario = u.rut_usuario
        JOIN sala s ON r.id_sala = s.id_sala
        WHERE r.id = ?
        `, [id]);

        await db.query("UPDATE reserva SET estado = 'Cancelada' WHERE id = ?", [id]);
        // 3. ENVIAR CORREO DE CANCELACIÓN (Si es el dueño)
            if (reservaRows.length > 0) {
                const data = reservaRows[0];
                const fecha_format = moment(data.fecha).format('YYYY-MM-DD');

                sendCancellationEmail (data.correo, {
                    nombre_usuario: `${data.nombre_usuario} ${data.apellido1} ${data.apellido2}`,
                    nombre_sala: data.nombre_sala,
                    fecha: fecha_format,
                    hora_inicio: data.hora_inicio,
                    hora_fin: data.hora_fin
                }).catch(e => console.error("Error email cancelacion:", e));
            }
        res.json({ message: 'Reserva eliminada correctamente' });

    } catch (error) {
        console.error('Error eliminando:', error);
        res.status(500).json({ error: 'Error al eliminar' });
    }
});

// Actualizar IDs de Google/Outlook (Tu lógica)
router.patch('/:id', async (req, res) => {
    const { id } = req.params;
    const { google_event_id, ms_event_id } = req.body;
    // ... (Tu código de patch, es compatible) ...
    try {
        let campos = [];
        let vals = [];
        if(google_event_id) { campos.push('google_event_id=?'); vals.push(google_event_id); }
        if(ms_event_id) { campos.push('ms_event_id=?'); vals.push(ms_event_id); }
        vals.push(id);
        
        await db.query(`UPDATE reserva SET ${campos.join(',')} WHERE id=?`, vals);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;