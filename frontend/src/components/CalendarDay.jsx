import React from 'react';
import moment from 'moment';

export default function CalendarDay({ fecha, reservas, salas, onAbrirModalNuevo, onAbrirModalEditar }) {
    const fechaActualStr = moment(fecha).format('YYYY-MM-DD');
    const horas = Array.from({ length: 17 }, (_, i) => i + 7); 

    const estaOcupadaPorReservaPrevia = (salaId, hora) => {
        return reservas.some(r => {
            const rFecha = moment(r.fecha).format('YYYY-MM-DD');
            const hInicio = parseInt(r.hora_inicio.split(':')[0]);
            const hFin = parseInt(r.hora_fin.split(':')[0]);
            return rFecha === fechaActualStr && Number(r.id_sala) === Number(salaId) && hora > hInicio && hora < hFin;
        });
    };

    const getReservaInicio = (salaId, hora) => {
        return reservas.find(r => {
            const rFecha = moment(r.fecha).format('YYYY-MM-DD');
            const hInicio = parseInt(r.hora_inicio.split(':')[0]);
            return rFecha === fechaActualStr && Number(r.id_sala) === Number(salaId) && hInicio === hora;
        });
    };

    return (
        <div className="calendar-day-view" style={{ overflowX: 'auto', marginTop: '10px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px', tableLayout: 'fixed' }}>
                <thead>
                    <tr>
                        <th style={{ width: '60px', padding: '10px', border: '1px solid var(--border-color)' }}>Hora</th>
                        {salas.map(sala => (
                            <th 
                                key={sala.id || sala.id_sala} 
                                style={{ 
                                    padding: '10px', 
                                    border: '1px solid var(--border-color)', 
                                    backgroundColor: 'var(--bg-color)',
                                    color: 'var(--text-color-primary)' 
                                }}
                            >
                                {sala.nombre_sala || sala.nombre}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {horas.map(hora => (
                        <tr key={hora}>
                            <td style={{ 
                                padding: '10px', 
                                fontWeight: 'bold', 
                                border: '1px solid var(--border-color)', 
                                textAlign: 'center', 
                                height: '60px',
                                color: 'var(--text-color-secondary)'
                            }}>
                                {hora}:00
                            </td>
                            {salas.map(sala => {
                                const idSala = sala.id_sala || sala.id;

                                if (estaOcupadaPorReservaPrevia(idSala, hora)) return null;

                                const reserva = getReservaInicio(idSala, hora);
                                let rowSpan = 1;
                                if (reserva) {
                                    const hInicio = parseInt(reserva.hora_inicio.split(':')[0]);
                                    const hFin = parseInt(reserva.hora_fin.split(':')[0]);
                                    rowSpan = hFin - hInicio;
                                }

                                return (
                                    <td 
                                        key={idSala + hora}
                                        rowSpan={rowSpan}
                                        style={{ 
                                            border: '1px solid var(--border-color)', 
                                            padding: '2px', 
                                            height: '60px', 
                                            verticalAlign: 'top' 
                                        }}
                                        onClick={() => !reserva && onAbrirModalNuevo(fechaActualStr)}
                                    >
                                        {reserva && (
                                            <div
                                                onClick={(e) => { e.stopPropagation(); onAbrirModalEditar(reserva); }}
                                                style={{
                                                    background: reserva.color || 'var(--primary-color)',
                                                    color: reserva.textColor || '#fff',
                                                    border: reserva.border || 'none',
                                                    borderRadius: '4px',
                                                    padding: '5px',
                                                    fontSize: '0.85rem',
                                                    height: '100%',
                                                    cursor: (reserva.esAjena || reserva.motivo?.includes('MANTENCIÓN')) ? 'not-allowed' : 'pointer',
                                                    boxSizing: 'border-box',
                                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                                }}
                                            >
                                                {reserva.title === '⛔ EN MANTENCIÓN' ? '⛔' : 
                                                 reserva.esAjena ? '🔒' : '✅'} Reservado
                                            </div>
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}