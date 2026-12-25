import React from 'react';
import moment from 'moment';

const NOMBRES_DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function CalendarWeek({ fecha, reservas, salas, onAbrirModalNuevo, onAbrirModalEditar }) {
    const startOfWeek = moment(fecha).startOf('isoWeek'); 
    const diasSemana = Array.from({ length: 7 }, (_, i) => startOfWeek.clone().add(i, 'days'));
    const horas = Array.from({ length: 17 }, (_, i) => i + 7); 

    const estaOcupadaPorReservaPrevia = (dia, hora) => {
        const fechaCelda = dia.format('YYYY-MM-DD');
        return reservas.some(r => {
            const fechaReserva = moment(r.fecha).format('YYYY-MM-DD');
            const hInicio = parseInt(r.hora_inicio.split(':')[0]);
            const hFin = parseInt(r.hora_fin.split(':')[0]);
            return fechaReserva === fechaCelda && hora > hInicio && hora < hFin;
        });
    };

    const getReservaInicio = (dia, hora) => {
        const fechaCelda = dia.format('YYYY-MM-DD');
        return reservas.find(r => {
            const fechaReserva = moment(r.fecha).format('YYYY-MM-DD');
            const hInicio = parseInt(r.hora_inicio.split(':')[0]);
            return fechaReserva === fechaCelda && hInicio === hora;
        });
    };

    return (
        <div className="calendar-week-view" style={{ overflowX: 'auto', marginTop: '10px' }}>
            <table className="week-table" style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px', tableLayout: 'fixed' }}>
                <thead>
                    <tr>
                        <th className="time-column-header" style={{ width: '60px', padding: '10px', border: '1px solid var(--border-color)' }}>Hora</th>
                        
                        {diasSemana.map(dia => {
                            const esHoy = moment().isSame(dia, 'day');
                            return (
                                <th 
                                    key={dia.toString()} 
                                    className={`day-header ${esHoy ? 'today' : ''}`}
                                    style={{ 
                                        padding: '10px', 
                                        border: '1px solid var(--border-color)', 
                                        backgroundColor: esHoy ? 'rgba(0, 123, 255, 0.1)' : 'var(--bg-color)',
                                        color: esHoy ? 'var(--primary-color)' : 'var(--text-color-primary)'
                                    }}
                                >
                                    <div style={{ textTransform: 'uppercase', fontSize: '0.8rem', opacity: 0.8 }}>
                                        {NOMBRES_DIAS[dia.day()]}
                                    </div>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
                                        {dia.format('D')}
                                    </div>
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {horas.map(hora => (
                        <tr key={hora}>
                            <td className="time-cell" style={{ 
                                padding: '10px', 
                                fontWeight: 'bold', 
                                border: '1px solid var(--border-color)', 
                                textAlign: 'center', 
                                height: '60px',
                                fontSize: '0.9rem',
                                color: 'var(--text-color-secondary)'
                            }}>
                                {hora}:00
                            </td>

                            {diasSemana.map(dia => {
                                if (estaOcupadaPorReservaPrevia(dia, hora)) return null;

                                const reserva = getReservaInicio(dia, hora);
                                let rowSpan = 1;
                                if (reserva) {
                                    const hInicio = parseInt(reserva.hora_inicio.split(':')[0]);
                                    const hFin = parseInt(reserva.hora_fin.split(':')[0]);
                                    rowSpan = hFin - hInicio;
                                }

                                const sala = reserva ? salas.find(s => (s.id_sala || s.id) == reserva.id_sala) : null;
                                const salaNombre = sala ? (sala.nombre_sala || sala.nombre) : 'Sala';

                                return (
                                    <td 
                                        key={dia.toString() + hora}
                                        rowSpan={rowSpan}
                                        className="grid-cell"
                                        style={{ 
                                            border: '1px solid var(--border-color)', 
                                            padding: '2px', 
                                            height: '60px', 
                                            verticalAlign: 'top',
                                            cursor: !reserva ? 'pointer' : 'default'
                                        }}
                                        onClick={() => !reserva && onAbrirModalNuevo(dia.format('YYYY-MM-DD'))}
                                    >
                                        {reserva && (
                                            <div
                                                className="booking-item"
                                                onClick={(e) => { e.stopPropagation(); onAbrirModalEditar(reserva); }}
                                                style={{
                                                    background: reserva.color || 'var(--primary-color)',
                                                    color: reserva.textColor || '#fff',
                                                    border: reserva.border || 'none',
                                                    borderRadius: '4px',
                                                    padding: '5px',
                                                    fontSize: '0.75rem',
                                                    height: '100%',
                                                    overflow: 'hidden',
                                                    cursor: (reserva.esAjena || reserva.motivo?.includes('MANTENCIÓN')) ? 'not-allowed' : 'pointer',
                                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                                }}
                                                title={reserva.title || salaNombre}
                                            >
                                                <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>{salaNombre}</div>
                                                <div style={{ opacity: 0.9 }}>
                                                    {reserva.title === '⛔ EN MANTENCIÓN' ? '⛔ BLOQUEO' : 
                                                     reserva.esAjena ? '🔒 Ocupado' : 
                                                     reserva.motivo || 'Reservado'}
                                                </div>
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