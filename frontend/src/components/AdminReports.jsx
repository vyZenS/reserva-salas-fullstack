import React, { useState, useEffect } from 'react';
import { BarChart3, Download, Users, DoorOpen, PieChart, FileText, ArrowLeft } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Link } from 'react-router-dom';

export default function AdminReports() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('http://localhost:3000/api/reportes/dashboard-stats')
            .then(res => res.json())
            .then(data => {
                setStats(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    // --- PDF ---
    const exportarPDF = () => {
        if (!stats) return;
        const doc = new jsPDF();
        const fecha = new Date().toLocaleDateString('es-CL', { weekday:'long', year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' });

        doc.setFontSize(22);
        doc.setTextColor(0, 123, 255);
        doc.text("Reporte de Gestión de Espacios", 14, 20);
        
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generado el: ${fecha}`, 14, 28);
        doc.line(14, 32, 196, 32);

        // Resumen
        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text("Resumen Ejecutivo", 14, 45);

        const salaTop = stats.salas[0]?.nombre_sala || 'N/A';
        const usuarioTop = stats.usuarios[0]?.nombre || 'N/A';

        autoTable(doc, {
            startY: 50,
            head: [['Métrica', 'Valor Destacado']],
            body: [
                ['Total Histórico de Reservas', stats.total],
                ['Espacio Más Utilizado', salaTop],
                ['Usuario Más Activo', usuarioTop]
            ],
            theme: 'plain',
            styles: { fontSize: 11, cellPadding: 3 },
            headStyles: { fillColor: [240, 240, 240], textColor: 50, fontStyle: 'bold' },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 80 } }
        });

        // Salas
        doc.text("Detalle de Ocupación por Sala", 14, doc.lastAutoTable.finalY + 15);
        const dataSalas = stats.salas.map(s => [s.nombre_sala, s.total_reservas + ' reservas']);
        
        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 20,
            head: [['Nombre de la Sala', 'Reservas Totales']],
            body: dataSalas,
            theme: 'striped',
            headStyles: { fillColor: [0, 123, 255] },
            styles: { fontSize: 10, halign: 'left' },
            alternateRowStyles: { fillColor: [245, 247, 250] }
        });

        // Usuarios
        doc.text("Usuarios Más Activos (Top 5)", 14, doc.lastAutoTable.finalY + 15);
        const dataUsuarios = stats.usuarios.map((u, index) => [`#${index + 1}`, u.nombre, u.reservas_creadas]);

        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 20,
            head: [['Ranking', 'Nombre Usuario', 'Total Reservas']],
            body: dataUsuarios,
            theme: 'striped',
            headStyles: { fillColor: [40, 167, 69] },
            styles: { fontSize: 10, halign: 'center' },
            columnStyles: { 1: { halign: 'left' } }
        });

        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150);
            doc.text(`Página ${i} de ${pageCount} - Sistema de Reservas UTalca`, 105, 290, { align: 'center' });
        }

        doc.save(`Reporte_Gestion_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    // --- EXCEL ---
    const exportarExcel = () => {
        if (!stats) return;
        let csvContent = "data:text/csv;charset=utf-8,";
        
        csvContent += "REPORTE DE OCUPACION POR SALA\n";
        csvContent += "Sala,Total Reservas\n";
        stats.salas.forEach(s => csvContent += `${s.nombre_sala},${s.total_reservas}\n`);

        csvContent += "\nUSUARIOS MAS ACTIVOS\n";
        csvContent += "Nombre,Reservas Realizadas\n";
        stats.usuarios.forEach(u => csvContent += `${u.nombre},${u.reservas_creadas}\n`);

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "reporte_admin_espacios.csv");
        document.body.appendChild(link);
        link.click();
    };

    if (loading) return <div style={{ padding: '20px', textAlign: 'center' }}>Cargando métricas...</div>;
    if (!stats) return <div style={{ padding: '20px', textAlign: 'center', color: 'red' }}>Error al cargar datos.</div>;

    const dataSalas = stats.salas || [];
    const maxReservas = Math.max(...dataSalas.map(s => s.total_reservas), 10);

    return (
        <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto', color: 'var(--text-color-primary)' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                    <BarChart3 /> Reportes Administrativos
                </h2>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                    
                    {/* 1. BOTÓN VOLVER */}
                    <Link to="/dashboard" className="btn-report back">
                        <ArrowLeft size={18} /> Volver
                    </Link>

                    {/* 2. BOTÓN PDF */}
                    <button onClick={exportarPDF} className="btn-report pdf">
                        <FileText size={18} /> PDF
                    </button>

                    {/* 3. BOTÓN EXCEL */}
                    <button onClick={exportarExcel} className="btn-report excel">
                        <Download size={18} /> Excel
                    </button>
                </div>
            </div>

            {/* TARJETAS KPI */}
            <div className="history-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <div className="stat-card">
                    <div style={{ background: '#e0f2fe', padding: '10px', borderRadius: '50%', color: '#0284c7' }}>
                        <BarChart3 size={24} />
                    </div>
                    <div>
                        <h4>{stats.total}</h4>
                        <p>Total Reservas Históricas</p>
                    </div>
                </div>
                
                <div className="stat-card">
                    <div style={{ background: '#dcfce7', padding: '10px', borderRadius: '50%', color: '#16a34a' }}>
                        <DoorOpen size={24} />
                    </div>
                    <div>
                        <h4>{dataSalas[0]?.nombre_sala || 'N/A'}</h4>
                        <p>Espacio Más Solicitado</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div style={{ background: '#fef9c3', padding: '10px', borderRadius: '50%', color: '#ca8a04' }}>
                        <Users size={24} />
                    </div>
                    <div>
                        <h4>{stats.usuarios?.[0]?.nombre || 'N/A'}</h4>
                        <p>Usuario Top</p>
                    </div>
                </div>
            </div>

            {/* GRÁFICO BARRAS */}
            <div className="stat-card" style={{ display: 'block', marginBottom: '20px' }}>
                <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <PieChart size={20} /> Ocupación por Espacio
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {dataSalas.map((sala, index) => {
                        const porcentaje = (sala.total_reservas / maxReservas) * 100;
                        return (
                            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <div style={{ width: '150px', fontSize: '0.9rem', fontWeight: '500', textAlign: 'right' }}>
                                    {sala.nombre_sala}
                                </div>
                                <div style={{ flex: 1, background: 'var(--border-color)', borderRadius: '10px', height: '20px', overflow: 'hidden' }}>
                                    <div style={{ width: `${porcentaje}%`, height: '100%', background: 'var(--primary-color)', borderRadius: '10px', transition: 'width 1s ease' }}></div>
                                </div>
                                <div style={{ width: '40px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                                    {sala.total_reservas}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* TABLA USUARIOS */}
            <div className="stat-card" style={{ display: 'block' }}>
                <h3 style={{ marginBottom: '15px' }}>🏆 Top 5 Usuarios Activos</h3>
                <div className="history-table-container">
                    <table className="history-table">
                        <thead>
                            <tr>
                                <th>Ranking</th>
                                <th>Usuario</th>
                                <th>Reservas Creadas</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats.usuarios || []).map((u, i) => (
                                <tr key={i}>
                                    <td style={{ fontWeight: 'bold' }}>#{i + 1}</td>
                                    <td>{u.nombre}</td>
                                    <td>{u.reservas_creadas}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}