import React, { useState, useMemo } from 'react';
import moment from 'moment';
import { jsPDF } from 'jspdf';         
import autoTable from 'jspdf-autotable'

export default function HistoryModal({ isOpen, onClose, reservas, salas, mostrarNotificacion }) {
    // 1. HOOKS SIEMPRE AL PRINCIPIO
    const [fechaInicio, setFechaInicio] = useState('');
    const [fechaFin, setFechaFin] = useState('');
    const [filtroSala, setFiltroSala] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');

    // Calcular duración
    const calcularHoras = (hora_inicio, hora_fin) => {
        const start = moment(hora_inicio, 'HH:mm');
        const end = moment(hora_fin, 'HH:mm');
        return moment.duration(end.diff(start)).asHours();
    };

    // Lógica de Filtrado (useMemo)
    const reservasFiltradas = useMemo(() => {
        // Si no hay reservas, retornamos vacío para evitar errores
        if (!reservas) return [];

        return reservas.filter(r => {
            const fechaReserva = moment(r.fecha);

            // Filtro Fecha
            if (fechaInicio && fechaReserva.isBefore(moment(fechaInicio), 'day')) return false;
            if (fechaFin && fechaReserva.isAfter(moment(fechaFin), 'day')) return false;

            // Filtro Sala
            if (filtroSala) {
                const idSalaReserva = r.id_sala || r.id; // Fallback por si acaso
                if (idSalaReserva.toString() !== filtroSala.toString()) return false;
            }

            // Filtro Estado
            const estado = r.estado || 'Confirmada';
            if (filtroEstado && estado !== filtroEstado) return false;

            return true;
        }).sort((a, b) => moment(b.fecha) - moment(a.fecha));
    }, [reservas, fechaInicio, fechaFin, filtroSala, filtroEstado]);

    // Estadísticas con usememo
    const stats = useMemo(() => {
        const totalReservas = reservasFiltradas.length;
        const totalHoras = reservasFiltradas.reduce((acc, curr) => {
            return acc + calcularHoras(curr.hora_inicio, curr.hora_fin);
        }, 0);
        return { totalReservas, totalHoras: totalHoras.toFixed(1) };
    }, [reservasFiltradas]);

    // Manejador de fechas
    const handleFechaChange = (tipo, valor) => {
        if (tipo === 'inicio') {
            if (fechaFin && moment(valor).isAfter(fechaFin)) {
                mostrarNotificacion("❌ La fecha inicial no puede ser mayor a la final.");
                return;
            }
            setFechaInicio(valor);
        } else {
            if (fechaInicio && moment(valor).isBefore(fechaInicio)) {
                mostrarNotificacion("❌ La fecha final no puede ser anterior a la inicial.");
                return;
            }
            setFechaFin(valor);
        }
    };

    // Exportar PDF
    const exportarPDF = () => {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text('Historial de Reservas - UTalca', 14, 22);

        doc.setFontSize(11);
        doc.text(`Generado el: ${moment().format('DD/MM/YYYY HH:mm')}`, 14, 30);
        doc.text(`Total Reservas: ${stats.totalReservas} | Horas Totales: ${stats.totalHoras}`, 14, 36);

        const tableColumn = ["Fecha", "Sala", "Horario", "Estado"];
        const tableRows = reservasFiltradas.map(r => {
            const salaNombre = salas.find(s => s.id === r.id_sala || s.id_sala === r.id_sala)?.nombre_sala || 'Sala desconocida';
            return [
                moment(r.fecha).format('DD/MM/YYYY'),
                salaNombre,
                `${r.hora_inicio.slice(0,5)} - ${r.hora_fin.slice(0,5)}`,
                r.estado || 'Confirmada'
            ];
        });

        autoTable(doc,{
            startY: 45,
            head: [tableColumn],
            body: tableRows,
            theme: 'grid',
            headStyles: { fillColor: [0, 123, 255] },
        });

        doc.save(`historial_reservas_${moment().format('YYYYMMDD')}.pdf`);
        mostrarNotificacion("✅ Historial exportado a PDF correctamente");
    };
    if (!isOpen) return null;

    return (
        <div className="modal-overlay visible" style={{zIndex: 9999}}>
            <div className="modal-content history-modal" style={{ maxWidth: '850px', width: '95%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2>📜 Historial de Actividad</h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-color-secondary)' }}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                {/* FILTROS */}
                <div className="history-filters">
                    <div className="filter-group">
                        <label>Desde:</label>
                        <input type="date" value={fechaInicio} onChange={(e) => handleFechaChange('inicio', e.target.value)} />
                    </div>
                    <div className="filter-group">
                        <label>Hasta:</label>
                        <input type="date" value={fechaFin} onChange={(e) => handleFechaChange('fin', e.target.value)} />
                    </div>
                    <div className="filter-group">
                        <label>Sala:</label>
                        <select value={filtroSala} onChange={(e) => setFiltroSala(e.target.value)}>
                            <option value="">Todas las salas</option>
                            {salas.map(s => (
                                <option key={s.id_sala || s.id} value={s.id_sala || s.id}>
                                    {s.nombre_sala || s.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                    {/* Agregado filtro estado para usar la variable setFiltroEstado */}
                    <div className="filter-group">
                        <label>Estado:</label>
                        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                            <option value="">Todos los estados</option>
                            <option value="Confirmada">Confirmada</option>
                            <option value="Cancelada">Cancelada</option>
                            <option value="Pendiente">Pendiente</option>
                        </select>
                    </div>
                </div>

                {/* ESTADÍSTICAS */}
                <div className="history-stats">
                    <div className="stat-card">
                        <i className="fa-solid fa-calendar-check"></i>
                        <div>
                            <h4>{stats.totalReservas}</h4>
                            <p>Reservas</p>
                        </div>
                    </div>
                    <div className="stat-card">
                        <i className="fa-regular fa-clock"></i>
                        <div>
                            <h4>{stats.totalHoras} h</h4>
                            <p>Tiempo Total</p>
                        </div>
                    </div>
                    <div className="stat-card action" onClick={exportarPDF}>
                        <i className="fa-solid fa-file-pdf"></i>
                        <div>
                            <h4>PDF</h4>
                            <p>Exportar</p>
                        </div>
                    </div>
                </div>

                {/* TABLA */}
                <div className="history-table-container">
                    <table className="history-table">
                        <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Sala</th>
                            <th>Horario</th>
                            <th>Estado</th>
                        </tr>
                        </thead>
                        <tbody>
                        {reservasFiltradas.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#888' }}>
                                    No se encontraron reservas.
                                </td>
                            </tr>
                        ) : (
                            reservasFiltradas.map(r => {
                                const sala = salas.find(s => (s.id_sala || s.id) == r.id_sala);
                                return (
                                    <tr key={r.id}>
                                        <td>{moment(r.fecha).format('DD/MM/YYYY')}</td>
                                        <td>
                                                <span className="sala-badge" style={{
                                                    backgroundColor: sala?.color || '#eee',
                                                    color: '#333',
                                                    border: '1px solid rgba(0,0,0,0.1)'
                                                }}>
                                                    {sala?.nombre_sala || `Sala ${r.id_sala}`}
                                                </span>
                                        </td>
                                        <td>{r.hora_inicio.slice(0,5)} - {r.hora_fin.slice(0,5)}</td>
                                        <td>
                                                <span className={`status-badge ${(r.estado || 'Confirmada').toLowerCase()}`}>
                                                    {r.estado || 'Confirmada'}
                                                </span>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}