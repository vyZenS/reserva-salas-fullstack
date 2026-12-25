const cron = require('node-cron');
const db = require('../config/db');
const moment = require('moment');
const { sendReminderEmail } = require('./mailer');

const iniciarRecordatorios = () => {
    console.log('⏰ Servicio de recordatorios iniciado...');

    cron.schedule('0 * * * *', async () => {
        console.log("🔍 Buscando reservas para mañana...");

        try {
            const tomorrow = moment().add(1, 'days').format('YYYY-MM-DD');

            const [reservas] = await db.query(`
            SELECT r.id, r.fecha, r.hora_inicio, r.hora_fin, u.correo, u.nombre_usuario, u.apellido1, u.apellido2, s.nombre_sala
            FROM reserva r
            JOIN usuario u ON r.rut_usuario = u.rut_usuario
            JOIN sala s ON r.id_sala = s.id_sala
            WHERE r.fecha = ? 
            AND r.estado = 'Confirmada'
            AND r.recordatorio_enviado = 0
            `, [tomorrow]);

            if (reservas.length === 0) return ;

            console.log(`📨 Enviando recordatorios a ${reservas.length} reservas para el ${tomorrow}`)

            for (const r of reservas) {
                const enviado = await sendReminderEmail(r.correo, {
                    nombre_usuario: `${r.nombre_usuario} ${r.apellido1} ${r.apellido2}`,
                    nombre_sala: r.nombre_sala,
                    fecha: moment(r.fecha).format('YYYY-MM-DD'),
                    hora_inicio: r.hora_inicio,
                    hora_fin: r.hora_fin
                });

                if (enviado) {
                    await db.query('UPDATE reserva SET recordatorio_enviado = 1 WHERE id = ?', [r.id]);
                    console.log(`   ✅ Recordatorio marcado para reserva #${r.id}`);
                }
            }
        } catch (error) {
            console.error('Error enviando recordatorios:', error);
        }
    });
}

module.exports = iniciarRecordatorios;