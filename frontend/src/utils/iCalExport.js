import { createEvents } from 'ics';
import { saveAs } from 'file-saver';
import moment from 'moment'; // Usaremos moment para parsear fechas de forma segura

// (Asegúrate de tener instalados: npm install ics file-saver moment)

// Función auxiliar robusta para formatear la fecha
function formatICSDate(fecha, hora) {
  // Primero, aseguramos que la fecha sea un objeto moment
  // Esto maneja si 'fecha' es un string "YYYY-MM-DD" o un objeto Date
  const fechaObj = moment(fecha);
  
  // Segundo, parseamos la hora
  const [horas, minutos] = hora.split(':').map(Number);
  
  // Asignamos la hora al objeto fecha
  fechaObj.hours(horas);
  fechaObj.minutes(minutos);
  
  // Convertimos a array [YYYY, M, D, H, m] (moment usa meses 1-12)
  return [fechaObj.year(), fechaObj.month() + 1, fechaObj.date(), fechaObj.hours(), fechaObj.minutes()];
}

export function exportAllToICal(reservas, salas) {
  if (!reservas || reservas.length === 0) {
    alert("No hay reservas para exportar.");
    return;
  }

  try {
    const events = reservas.map(reserva => {
      const sala = salas.find(s => (s.id_sala || s.id) == reserva.id_sala);
      const salaNombre = sala ? (sala.nombre_sala || sala.nombre) : `Sala ${reserva.id_sala}`;
      const salaUbicacion = sala ? sala.ubicacion : 'FEN, UTalca';

      // --- ESTA ES LA LÓGICA DE ROBUSTEZ ---
      // 1. Determinar la fecha correcta
      const fechaEvento = reserva.fecha || moment(reserva.start).format('YYYY-MM-DD');
      // 2. Determinar la hora de inicio correcta (buscando en todos los nombres posibles)
      const horaInicio = reserva.hora_inicio || reserva.hora_inic || moment(reserva.start).format('HH:mm');
      // 3. Determinar la hora de fin correcta
      const horaFin = reserva.hora_fin || moment(reserva.end).format('HH:mm');
      // --- FIN DE LA LÓGICA ---

      return {
        title: `Reserva: ${salaNombre}`,
        location: salaUbicacion,
        start: formatICSDate(fechaEvento, horaInicio),
        end: formatICSDate(fechaEvento, horaFin),
        status: 'CONFIRMED',
        busyStatus: 'BUSY',
      };
    });

    createEvents(events, (error, value) => {
      if (error) { 
        console.error("Error creando iCal:", error); 
        alert("Error al generar el archivo iCal.");
        return; 
      }
      const blob = new Blob([value], { type: 'text/calendar;charset=utf-8' });
      saveAs(blob, `mis_reservas_fen.ics`);
    });

  } catch (error) {
    console.error("Error fatal al procesar reservas para iCal:", error);
    alert("Ocurrió un error inesperado al exportar.");
  }
}