import React, { useState } from 'react';

export default function NotificationPanel({ notificaciones, onLimpiar, onMarcarLeidas }) {
    const [isOpen, setIsOpen] = useState(false);
    const [hoverBorrar, setHoverBorrar] = useState(false);
    const noLeidas = notificaciones.filter(n => !n.leida).length;

    const toggleOpen = () => {
        if (!isOpen && onMarcarLeidas) {
            onMarcarLeidas(); // Marca como leídas al abrir
        }
        setIsOpen(!isOpen);
    };

    const getIcon = (msg) => {
        const iconStyle = { fontSize: '1.1rem', marginTop: '2px' };
        if (msg.includes('✅') || msg.includes('Exito')) return <span className="notif-icon success"><i className="fa-solid fa-circle-check"></i></span>;
        if (msg.includes('⚠️') || msg.includes('advertencia')) return <span className="notif-icon warn"><i className="fa-solid fa-triangle-exclamation"></i></span>;
        if (msg.includes('❌') || msg.includes('Error')) return <span className="notif-icon error"><i className="fa-solid fa-circle-xmark"></i></span>;
        return <span style={{color: '#007bff', ...iconStyle}}><i className={"fa-solid fa-circle-info"}></i></span>;
    };

    return (
        <div style={{ position: 'relative' }}>
            {/* Campanita */}
            <div onClick={toggleOpen} style={{ cursor: 'pointer', position: 'relative', padding: '10px' }}>
                <i className="fa-solid fa-bell" style={{ fontSize: '1.2rem' }}></i>
                {noLeidas > 0 && (
                    <span style={{
                        position: 'absolute', top: 0, right: 0,
                        background: 'red', color: 'white',
                        borderRadius: '50%', fontSize: '10px',
                        width: '18px', height: '18px', display: 'flex',
                        alignItems: 'center', justifyContent: 'center'
                    }}>
                        {noLeidas}
                    </span>
                )}
            </div>

            {/* Panel */}
            {isOpen && (
                <div style={{
                    position: 'absolute', top: '40px', right: 0,
                    width: '300px', background: 'var(--card-bg-color, white)',
                    border: '1px solid #ccc', borderRadius: '8px',
                    boxShadow: '0 5px 15px rgba(0,0,0,0.2)', zIndex: 1000,
                    maxHeight: '400px', overflowY: 'auto'
                }}>
                    <div style={{
                        padding: '10px', borderBottom: '1px solid #eee',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                    }}>
                        <span style={{ fontWeight: 'bold' }}>Notificaciones</span>
                        <button
                            onClick={onLimpiar}
                            onMouseEnter={() => setHoverBorrar(true)}
                            onMouseLeave={() => setHoverBorrar(false)}
                            style={{
                                background: hoverBorrar ? '#dc3545' : 'transparent',
                                border: hoverBorrar ? '1px solid #dc3545' : '1px solid #ccc',
                                color: hoverBorrar ? 'white' : 'gray',
                                // FORMATO DEL BOTÓN
                                cursor: 'pointer',
                                fontSize: '12px',       // Ajusta aquí si la letra sigue fea
                                fontWeight: '700',
                                padding: '1px 50px 1px 50px',
                                borderRadius: '40px',   // Forma de píldora
                                transition: 'all 0.2s', // Animación suave
                                fontFamily: 'inherit'   // Usa la fuente de tu app
                            }}
                        >
                            Borrar todo
                        </button>
                    </div>

                    <div>
                        {notificaciones.length === 0 ? (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
                                Sin notificaciones
                            </div>
                        ) : (
                            notificaciones.slice().map(n => (
                                <div key={n.id} className={`notif-item ${n.leida ? 'leida' : 'unread'}`} style={{
                                    padding: '10px',
                                    borderBottom: '1px solid #eee',
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '10px'
                                }}>
                                    {getIcon(n.mensaje)}

                                    <div className="notif-content">
                                        <p style={{ margin: '0 0 4px 0', lineHeight: '1.2' }}>{n.mensaje}</p>
                                        <small style={{ color: '#888' }}>
                                            {new Date(n.fecha).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                        </small>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}