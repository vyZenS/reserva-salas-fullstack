import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
    CalendarDays, Sun, Moon, UserCircle, LogOut, Settings, 
    MapPin, Download, Share2, History, Heart, Filter, BarChart3 // <--- IMPORTAR HEART Y FILTER
} from 'lucide-react';
import { SALA_COLORES } from '../constants/salas';
import { exportAllToICal } from '../utils/iCalExport';
import { useFavorites } from '../hooks/useFavorites'; // <--- IMPORTAR EL HOOK

export default function Sidebar({
    salas,
    reservations,
    isDarkMode,
    setDarkMode,
    isGoogleLoggedIn,
    googleLogin,
    googleLogout,
    onSyncWithGoogle,
    isOutlookLoggedIn,
    outlookLogin,
    outlookLogout,
    onSyncWithOutlook,
    onOpenHistory,
    // Agregamos esto para manejar el historial de notificaciones desde el sidebar si quisieras
    historialNotificaciones 
}) {
    const usuario = JSON.parse(localStorage.getItem('usuarioActivo'));
    
    // --- LÓGICA DE FAVORITOS ---
    const { favoritos, toggleFavorite } = useFavorites();
    const [mostrarSoloFavoritos, setMostrarSoloFavoritos] = useState(false);

    // Filtrar las salas si el switch está activado
    const salasVisibles = mostrarSoloFavoritos 
        ? salas.filter(s => favoritos.includes(s.id_sala || s.id))
        : salas;

    const handleExportICal = () => {
        if (!reservations || reservations.length === 0) {
            alert("Aún no hay reservas para exportar.");
            return;
        }
        exportAllToICal(reservations, salas);
    };

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <CalendarDays size={28} color="var(--primary-color)" />
                <h2>Reserva de Salas y Laboratorios</h2>
            </div>
            
            <nav className="sidebar-nav">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h3>Salas Disponibles</h3>
                    
                    {/* BOTÓN FILTRAR FAVORITOS */}
                    <button 
                        onClick={() => setMostrarSoloFavoritos(!mostrarSoloFavoritos)}
                        title={mostrarSoloFavoritos ? "Ver todas" : "Ver solo favoritos"}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: mostrarSoloFavoritos ? '#e11d48' : 'var(--text-color-secondary)',
                            transition: 'color 0.3s'
                        }}
                    >
                        <Filter size={18} />
                    </button>
                </div>

                <ul id="lista-salas-sidebar">
                    {salasVisibles.length === 0 && mostrarSoloFavoritos && (
                        <li style={{ fontSize: '0.8rem', color: 'var(--text-color-secondary)', fontStyle: 'italic' }}>
                            No tienes favoritos aún.
                        </li>
                    )}

                    {salasVisibles.map((sala, index) => {
                        const esFavorito = favoritos.includes(sala.id_sala || sala.id);
                        return (
                            <li key={sala.id_sala || sala.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div className={`sala-color-indicator ${SALA_COLORES[index % SALA_COLORES.length]}`}></div>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        <span style={{ fontWeight: 500 }}>{sala.nombre_sala || sala.nombre}</span>
                                        {(sala.ubicacion) && 
                                            <span style={{ fontSize: '0.75rem', color: 'var(--text-color-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <MapPin size={12} /> {sala.ubicacion}
                                            </span>
                                        }
                                    </div>
                                </div>

                                {/* CORAZÓN DE FAVORITO */}
                                <button 
                                    onClick={() => toggleFavorite(sala.id_sala || sala.id)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        padding: '5px'
                                    }}
                                >
                                    <Heart 
                                        size={16} 
                                        color={esFavorito ? "#e11d48" : "var(--text-color-secondary)"} 
                                        fill={esFavorito ? "#e11d48" : "none"} // Relleno si es favorito
                                    />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <div className="sidebar-actions">
                <h3>Acciones</h3>
                
                <button className="btn-secondary" onClick={onOpenHistory}>
                    <History size={16} /> Historial de Cambios
                </button>

                
                {usuario?.rol === 'admin' && (
                    <Link to="/admin-reportes" className="btn-secondary" style={{ textDecoration: 'none', color: 'inherit' }}>
                        <BarChart3 size={16} /> Reportes Admin
                    </Link>
                )}
                {/* ------------------------------------------- */}
                <button className="btn-secondary" onClick={handleExportICal}>
                    <Download size={16} /> Exportar iCal
                </button>
                
                {/* Lógica de Google */}
                {!isGoogleLoggedIn ? (
                    <button className="btn-secondary btn-google" onClick={googleLogin}>
                        <Share2 size={16} /> Conectar Google
                    </button>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <button className="btn-secondary btn-google-danger" onClick={googleLogout}>
                            Desconectar Google
                        </button>
                        <button className="btn-secondary sync-button" onClick={onSyncWithGoogle} title="Sincronizar reservas">
                            <Share2 size={16} /> Sincronizar Google
                        </button>
                    </div>
                )}

                {/* Lógica de Outlook */}
                {!isOutlookLoggedIn ? (
                    <button className="btn-secondary btn-ms" onClick={outlookLogin}>
                        <Share2 size={16} /> Conectar Outlook
                    </button>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <button className="btn-secondary btn-ms-danger" onClick={outlookLogout}>
                            Desconectar Outlook
                        </button>
                        <button className="btn-secondary sync-button" onClick={onSyncWithOutlook} title="Sincronizar reservas">
                            <Share2 size={16} /> Sincronizar Outlook
                        </button>
                    </div>
                )}
            </div>

            <div className="sidebar-footer">
                <div className="user-section">
                    <div className="user-info">
                        <div className="user-avatar">
                            {usuario?.foto_perfil ? (
                                <img src={usuario.foto_perfil} alt="Perfil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <UserCircle size={40} color="var(--text-color-secondary)" />
                            )}
                        </div>
                        <div className="user-details">
                            <strong className="user-name">{usuario?.nombre || 'Usuario'}</strong>
                            <span className="user-role">{usuario?.rol || 'Invitado'}</span>
                        </div>
                    </div>
                    
                    <div className="user-actions">
                        {usuario?.rol === 'admin' && (
                            <Link to="/admin-espacios" className="btn-manage" style={{ backgroundColor: 'var(--primary-color)', color: 'white', justifyContent: 'center' }}>
                                🛠️ Admin Salas
                            </Link>
                        )}
                        <Link to="/perfil" className="btn-manage">
                            <Settings size={16} /> Gestionar Perfil
                        </Link>
                        <button className="btn-logout" onClick={() => { localStorage.removeItem('usuarioActivo'); window.location.href = '/'; }}>
                            <LogOut size={16} /> Salir
                        </button>
                    </div>
                </div>

                 <div className="theme-switcher">
                    <Sun size={20} />
                    <label className="switch">
                        <input type="checkbox" checked={isDarkMode} onChange={() => setDarkMode(!isDarkMode)} />
                        <span className="slider round"></span>
                    </label>
                    <Moon size={20} />
                </div>
            </div>
        </aside>
    );
}