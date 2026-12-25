const nodemailer = require('nodemailer');
const moment = require('moment');
require('dotenv').config();
require('moment/locale/es')
moment.locale('es');

const isSmtpConfigured = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

const transporter = isSmtpConfigured
    ? nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT || 465),
        secure: Number(process.env.EMAIL_PORT || 465) === 465,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    })
    : null;

const formatDate = (fecha) => {
    if (!fecha) return 'Fecha no disponible';
    let fechaTexto = moment(fecha).format('dddd, D [de] MMMM [de] YYYY');
    return fechaTexto.charAt(0).toUpperCase() + fechaTexto.slice(1);
};

const formatHour = (hora) => {
    if (!hora) return '--:--';
    return moment(hora, ['HH:mm:ss', 'HH:mm']).format('HH:mm');
};

const generateHTML = (titulo, mensaje, color, datos) => {
    if (!datos) {
        console.error("❌ Error: generarHTML recibió datos undefined");
        return `<p>Error al generar correo: Faltan datos.</p>`;
    }

    const fechaMod = formatDate(datos.fecha);
    const horaInicioMod = formatHour(datos.hora_inicio);
    const horaFinMod = formatHour(datos.hora_fin);

    return `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 0; border: 1px solid #e0e0e0; border-radius: 12px; max-width: 600px; margin: auto; overflow: hidden; background-color: #ffffff;">
            
            <div style="background-color: ${color}; padding: 20px; text-align: center;">
                <h2 style="color: #ffffff; margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 1px;">${titulo}</h2>
            </div>

            <div style="padding: 30px;">
                <p style="font-size: 16px; color: #333;">Hola <strong>${datos.nombre_usuario}</strong>,</p>
                <p style="font-size: 16px; color: #555; line-height: 1.5;">${mensaje}</p>
                
                <div style="background-color: #f8f9fa; border-left: '5px solid ${color}; padding: 20px; margin: 25px 0; border-radius: 4px;">
                    <p style="margin: 8px 0; font-size: 15px;">
                        <strong>📍 Sala:</strong> <span style="color: #333;">${datos.nombre_sala}</span>
                    </p>
                    <p style="margin: 8px 0; font-size: 15px;">
                        <strong>📅 Fecha:</strong> <span style="color: #333;">${fechaMod}</span>
                    </p>
                    <p style="margin: 8px 0; font-size: 15px;">
                        <strong>⏰ Horario:</strong> <span style="color: #333;">${horaInicioMod} - ${horaFinMod} hrs</span>
                    </p>
                </div>

                <p style="font-size: 14px; color: #777; margin-top: 30px;">
                    Recuerda que puedes gestionar tus reservas ingresando a la plataforma.
                </p>
            </div>

            <div style="background-color: #f1f1f1; padding: 15px; text-align: center; border-top: 1px solid #e0e0e0;">
                <p style="font-size: 12px; color: #888; margin: 0;">
                    Sistema de Gestión de Reservas de Salas y Laboratorios - Universidad de Talca<br>
                    Este es un mensaje automático, por favor no responder.
                </p>
            </div>
        </div>
    `;
}

// Función para enviar correos (con fallback seguro si SMTP no está configurado)
const sendEmail = async (destinatario, asunto, contenidoHtml) => {
    if (!transporter) {
        console.log(`[Modo Demo] Correo simulado (SMTP no configurado) -> Para: ${destinatario} | Asunto: ${asunto}`);
        return true;
    }
    try {
        const info = await transporter.sendMail({
            from: `"Sistema de Reservas" <${process.env.EMAIL_USER}>`,
            to: destinatario,
            subject: asunto,
            html: contenidoHtml
        });
        console.log(`Correo enviado a ${destinatario} (${asunto}) ID: ${info.messageId}`);
        return true;
    } catch (error) {
        console.error('Error enviando correo:', error);
        return false;
    }
};

const sendConfirmationEmail = async (destinatario, datos) => {
    const html = generateHTML('Reserva Confirmada', 'Tu reserva ha sido registrada exitosamente en nuestro sistema.', '#56ab68', datos); // Verde
    return await sendEmail(destinatario, '✅ Confirmación de Reserva', html);
};

const sendModificationEmail = async (destinatario, datos) => {
    const html = generateHTML('Reserva Actualizada', 'Tu reserva ha sido modificada exitosamente en nuestro sistema.', '#e6a23c', datos);
    return await sendEmail(destinatario, '✏️ Actualización de Reserva', html);
};

const sendCancellationEmail = async (destinatario, datos) => {
    const html = generateHTML('Reserva Cancelada', 'Te informamos que tu reserva ha sido eliminada del sistema.', '#e4606d', datos);
    return await sendEmail(destinatario, '🗑️ Cancelación de Reserva', html);
};

const sendReminderEmail = async (destinatario, datos) => {
    const html = generateHTML('Recordatorio de Reserva', 'Te recordamos que tienes una reserva programada para el día de mañana.', '#8a74f9', datos);
    return await sendEmail(destinatario, '⏰ Recordatorio de Reserva', html);
};

module.exports = {
    sendConfirmationEmail,
    sendModificationEmail,
    sendCancellationEmail,
    sendReminderEmail
};

