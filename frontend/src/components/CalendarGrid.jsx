import React from 'react';
import moment from 'moment';

function CalendarGrid({ fecha, reservas, salas, coloresPastel, onAbrirModalNuevo, onAbrirModalEditar }) {
    const anio = fecha.getFullYear();
    const mes = fecha.getMonth();
    const diaSemanaEstandar = new Date(anio, mes, 1).getDay();
    const primerDiaAjustado = diaSemanaEstandar === 0 ? 6 : diaSemanaEstandar - 1;
    const diasEnMes = new Date(anio, mes + 1, 0).getDate();
    const hoy = moment().startOf('day');

    const celdasVacias = [];
    for (let i = 0; i < primerDiaAjustado; i++) {
        celdasVacias.push(<div key={`empty-${i}`} className="calendar-day not-current-month"></div>);
    }  

    const celdasDias = [];
    for (let dia = 1; dia <= diasEnMes; dia++) {
        const fechaDia = moment(new Date(anio, mes, dia)).format('YYYY-MM-DD');

        const esDiaPasado = moment(fechaDia).isBefore(hoy, 'day');

        // Filtramos las reservas del día
        const reservasDelDia = reservas.filter(r => {
             // Usamos moment para asegurar que el formato de comparación sea siempre YYYY-MM-DD
             const fechaReserva = moment(r.fecha || r.start).format('YYYY-MM-DD');
             return fechaReserva === fechaDia;
        });

        // Comprobamos si es hoy para resaltar
        const esHoy = moment().format('YYYY-MM-DD') === fechaDia;

        celdasDias.push(
            <div key={dia} className={`calendar-day ${esHoy ? 'today' : ''}`} onClick={() => onAbrirModalNuevo(fechaDia)}>
                <div className="day-number">{dia}</div>
                
                {reservasDelDia.map(reserva => {
                    const sala = salas.find(s => {
                        const salaId = s.id_sala || s.id;
                        return Number(salaId) === Number(reserva.id_sala);
                    });
 
                    const salaIdParaColor = sala ? (sala.id_sala || sala.id) : (reserva.id_sala || 0);
                    const salaNombre = sala ? (sala.nombre_sala || sala.nombre || sala.nombre_espacio) : `Sala ${reserva.id_sala}`;
                    
                    // Formato de hora (HH:mm)
                    const horaInicio = reserva.hora_inicio ? reserva.hora_inicio.substring(0, 5) : moment(reserva.start).format('HH:mm');

                    return (
                        <div 
                            key={reserva.id || Math.random()} 
                            className={`booking-item ${!reserva.color && !reserva.esAjena ? coloresPastel[(Number(salaIdParaColor) - 1) % coloresPastel.length] : ''}`}
                            
                            style={{
                                background: reserva.color || undefined, 
                                
                                color: reserva.textColor || (reserva.esAjena ? '#6B7280' : '#fff'),
                                border: reserva.border || (reserva.esAjena ? '1px dashed #9CA3AF' : 'none'),
                                cursor: (reserva.esAjena || reserva.motivo?.includes('MANTENCIÓN')) ? 'not-allowed' : 'pointer'
                            }}

                            onClick={(e) => { 
                                e.stopPropagation(); 
                                onAbrirModalEditar(reserva); 
                            }}
                            
                            title={reserva.title || `${salaNombre} - ${horaInicio}`}
                        >
                            {/* Mostramos ícono si es bloqueo */}
                            {reserva.title === '⛔ EN MANTENCIÓN' ? '⛔ MANTENCIÓN' : 
                            reserva.esAjena ? '🔒 Ocupado' : `${salaNombre} (${horaInicio})`}
                        </div>
                    );
                })}
            </div>
        );
    }

    return (
        <div className="calendar-grid" id="calendar-grid">
            {celdasVacias}
            {celdasDias}
        </div>
    );
}

export default CalendarGrid;