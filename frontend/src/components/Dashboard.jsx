import React, { useState, useEffect } from 'react';
import moment from 'moment';
import 'moment/dist/locale/es';

// --- COMPONENTES ---
import Sidebar from './Sidebar';
import ModalReserva from './ModalReserva';
import NotificationPanel from './notificationPanel'; 
import HistoryModal from "./HistoryModal";           
import CalendarWeek from './CalendarWeek';          
import CalendarDay from './CalendarDay';             
import CalendarGrid from './CalendarGrid';           

// --- HOOKS ---
import { useSalas } from '../hooks/useSalas';
import { useReservations } from '../hooks/useReservations';
import { useGoogleCalendar } from '../hooks/useGoogleCalendar';
import { useOutlookCalendar } from "../hooks/useOutlookCalendar"; 

// --- CONSTANTES ---
import { SALA_COLORES } from '../constants/salas';

const KEY_TEMA_GUARDADO = 'theme';
const CLASE_MODO_OSCURO = 'dark-mode';
const delay = (ms) => new Promise(res => setTimeout(res, ms));

// Configuración global de idioma
moment.locale('es');

export default function Dashboard() {
    // --- 1. HOOKS DE DATOS ---
    const { salas, loading: loadingSalas } = useSalas();
    const { 
        reservations, 
        loading: loadingRes, 
        addReservation, 
        editReservation, 
        removeReservation 
    } = useReservations();

    // --- 2. ESTADOS ---
    const [vista, setVista] = useState('mes');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isDarkMode, setDarkMode] = useState(() => localStorage.getItem(KEY_TEMA_GUARDADO) === 'dark');
    const [modalConfig, setModalConfig] = useState({ isOpen: false, data: null });
    const [notificacion, setNotificacion] = useState('');

    // Estados para historial
    const [historialNotificaciones, setHistorialNotificaciones] = useState(() => {
        const guardadas = localStorage.getItem('notificaciones');
        return guardadas ? JSON.parse(guardadas) : [];
    });
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    // --- 3. CALENDARIOS EXTERNOS ---
    const {
        isConnected: isGoogleLoggedIn,
        login: googleLogin,
        logout: googleLogout,
        createEvent: createGoogleEvent,
        updateEvent: updateGoogleEvent, 
        deleteEvent: deleteGoogleEvent
    } = useGoogleCalendar();

    const {
        isConnected: isOutlookLoggedIn,
        login: outlookLogin,
        logout: outlookLogout,
        createEvent: createOutlookEvent,
        updateEvent: updateOutlookEvent, 
        deleteEvent: deleteOutlookEvent
    } = useOutlookCalendar();

    // --- 4. EFECTOS ---

    useEffect(() => {
        document.body.classList.toggle(CLASE_MODO_OSCURO, isDarkMode);
        localStorage.setItem(KEY_TEMA_GUARDADO, isDarkMode ? 'dark' : 'light');
    }, [isDarkMode]);

    // Sincronización Automática al cargar
    useEffect(() => {
        const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
        if (!usuarioActivo) return;

        // Google
        const yaGoogle = sessionStorage.getItem('sync_google_offered') === 'true';
        if (isGoogleLoggedIn && !yaGoogle) {
            sessionStorage.setItem('sync_google_offered', 'true');
            const pendientes = reservations.filter(r => r.rut_usuario === usuarioActivo.rut && !r.google_event_id && r.estado !== 'Bloqueada');
            if (pendientes.length > 0) {
                setTimeout(() => {
                    if (window.confirm(`Tienes ${pendientes.length} reserva(s) pendientes en Google. ¿Sincronizar?`)) {
                        sincronizarReservasConGoogle();
                    }
                }, 1000);
            }
        }

        // Outlook
        const yaOutlook = sessionStorage.getItem('sync_outlook_offered') === 'true';
        if (isOutlookLoggedIn && !yaOutlook) {
            sessionStorage.setItem('sync_outlook_offered', 'true');
            const pendientes = reservations.filter(r => r.rut_usuario === usuarioActivo.rut && !r.ms_event_id && r.estado !== 'Bloqueada');
            if (pendientes.length > 0) {
                setTimeout(() => {
                    if (window.confirm(`Tienes ${pendientes.length} reserva(s) pendientes en Outlook. ¿Sincronizar?`)) {
                        sincronizarReservasConOutlook();
                    }
                }, 2000);
            }
        }
    }, [isGoogleLoggedIn, isOutlookLoggedIn, reservations]);

    // --- 5. NAVEGACIÓN ---
    const irMesSiguiente = () => {
        let newDate = moment(currentDate);
        if (vista === 'mes') newDate.add(1, 'months');
        else if (vista === 'semana') newDate.add(1, 'weeks');
        else newDate.add(1, 'days');
        setCurrentDate(newDate.toDate());
    };

    const irMesAnterior = () => {
        let newDate = moment(currentDate);
        if (vista === 'mes') newDate.subtract(1, 'months');
        else if (vista === 'semana') newDate.subtract(1, 'weeks');
        else newDate.subtract(1, 'days');
        setCurrentDate(newDate.toDate());
    };

    // --- 6. MANEJADORES ---

    const handleAbrirNuevo = (fecha) => {
        const hoy = moment().startOf('day');
        if (moment(fecha).isBefore(hoy)) {
            mostrarNotificacion("⚠️ No puedes reservar fechas anteriores a hoy");
            return;
        }
        setModalConfig({
            isOpen: true,
            data: { fecha, hora_inicio: '09:00', hora_fin: '10:00', esNuevo: true }
        });
    };

    const handleAbrirEditar = (reserva) => {
        let idReserva = reserva.id || reserva.resource?.id || reserva.extendedProps?.id || reserva.id_reserva;
        if (!idReserva) return alert("Error interno: ID no encontrado");

        const dataAdaptada = {
            id: idReserva,
            id_sala: reserva.id_sala || reserva.resource?.id_sala || reserva.salaId,
            fecha: reserva.fecha ? moment(reserva.fecha).format('YYYY-MM-DD') : moment(reserva.start).format('YYYY-MM-DD'),
            hora_inicio: reserva.hora_inicio ? reserva.hora_inicio.substring(0, 5) : moment(reserva.start).format('HH:mm'),
            hora_fin: reserva.hora_fin ? reserva.hora_fin.substring(0, 5) : moment(reserva.end).format('HH:mm'),
            motivo: reserva.motivo || '',
            rut_usuario: reserva.rut_usuario,
            google_event_id: reserva.google_event_id,
            ms_event_id: reserva.ms_event_id,
            estado: reserva.estado,
            esNuevo: false
        };
        setModalConfig({ isOpen: true, data: dataAdaptada });
    };

    // --- HANDLE GUARDAR ---
    const handleGuardarReserva = async (formData) => {
        const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
        if (!usuarioActivo) return;

        const datosAGuardar = { ...formData, rut_usuario: usuarioActivo.rut };

        console.log("🚀 Paso 1: Creando reserva en MySQL...");
        
        let result;
        try {
            if (formData.esNuevo) {
                result = await addReservation(datosAGuardar);
            } else {
                result = await editReservation(formData.id, datosAGuardar);
            }
        } catch (error) {
            console.error("❌ Error en MySQL:", error);
            mostrarNotificacion("❌ Error de conexión con la BD");
            return "Error BD";
        }

        if (result.success) {
            // ID real para usar en sincronización
            const reservaId = formData.esNuevo ? result.id : formData.id;
            
            setModalConfig({ isOpen: false, data: null });
            await delay(200);

            // Bloqueos no se sincronizan
            const esBloqueo = datosAGuardar.estado === 'Bloqueada' || (datosAGuardar.motivo && datosAGuardar.motivo.startsWith('🛑'));
            if (esBloqueo) {
                mostrarNotificacion(formData.esNuevo ? "🛑 Bloqueo creado exitosamente" : "🛑 Bloqueo actualizado");
                return null;
            }

            // Datos para calendarios
            const sala = salas.find(s => (s.id_sala || s.id) == datosAGuardar.id_sala);
            const salaNombre = sala ? (sala.nombre_sala || sala.nombre) : 'Sala';
            const ubicacion = sala?.ubicacion || 'FEN, UTalca';
            const descripcion = `Reserva realizada por: ${usuarioActivo.nombre}. Motivo: ${datosAGuardar.motivo}`;

            const eventData = {
                summary: `Reserva: ${salaNombre}`,
                location: ubicacion,
                description: descripcion,
                start: { dateTime: `${datosAGuardar.fecha}T${datosAGuardar.hora_inicio}:00`, timeZone: 'America/Santiago' },
                end: { dateTime: `${datosAGuardar.fecha}T${datosAGuardar.hora_fin}:00`, timeZone: 'America/Santiago' }
            };

            const outlookData = {
                subject: `Reserva: ${salaNombre}`,
                location: { displayName: ubicacion },
                body: { contentType: 'HTML', content: descripcion },
                start: eventData.start,
                end: eventData.end
            };

            // --- GOOGLE SYNC ---
            if (isGoogleLoggedIn) {
                try {
                    if (formData.esNuevo) {
                        console.log("📅 Creando en Google Calendar...");
                        const googleResponse = await createGoogleEvent(eventData);
                        await fetch(`http://localhost:3000/api/reservas/${reservaId}`, {
                            method: 'PATCH',
                            headers: {'Content-Type': 'application/json'},
                            body: JSON.stringify({ google_event_id: googleResponse.id })
                        });
                        mostrarNotificacion("✅ ¡Sincronizado con Google Calendar!");
                        await delay(1000);
                    } else if (formData.google_event_id && typeof updateGoogleEvent === 'function') {
                        console.log("✏️ Actualizando Google Calendar...");
                        await updateGoogleEvent(formData.google_event_id, eventData);
                        mostrarNotificacion("✅ Evento Google actualizado.");
                        await delay(1000);
                    }
                } catch (error) {
                    console.error("Error Google:", error);
                    mostrarNotificacion("⚠️ No se pudo sincronizar con Google");
                }
            }

            // --- OUTLOOK SYNC ---
            if (isOutlookLoggedIn) {
                try {
                    if (formData.esNuevo) {
                        const msResponse = await createOutlookEvent(outlookData);
                        await fetch(`http://localhost:3000/api/reservas/${reservaId}`, {
                            method: 'PATCH',
                            headers: {'Content-Type': 'application/json'},
                            body: JSON.stringify({ ms_event_id: msResponse.id })
                        });
                        mostrarNotificacion("✅ ¡Sincronizado con Outlook!");
                        await delay(1000);
                    } else if (formData.ms_event_id && typeof updateOutlookEvent === 'function') {
                        await updateOutlookEvent(formData.ms_event_id, outlookData);
                        mostrarNotificacion("✅ Evento Outlook actualizado.");
                        await delay(1000);
                    }
                } catch (error) {
                    console.error("Error Outlook:", error);
                    mostrarNotificacion("⚠️ No se pudo sincronizar con Outlook");
                }
            }

            mostrarNotificacion(formData.esNuevo ? "✨ ¡Reserva Creada Exitosamente!" : "✨ ¡Reserva Editada Exitosamente!");
            
            window.location.reload(); 

        } else {
            mostrarNotificacion(result.error || "❌ Error al guardar");
            return result.error;
        }
    };

    // --- HANDLE BORRAR ---
    const handleBorrarReserva = async (id) => {
        if (window.confirm("¿Eliminar reserva?")) {
            const reservaAEliminar = reservations.find(r => r.id === id);
            const success = await removeReservation(id);

            if (success) {
                setModalConfig({ isOpen: false, data: null });
                await delay(200);

                if (reservaAEliminar?.google_event_id && isGoogleLoggedIn) {
                    try { await deleteGoogleEvent(reservaAEliminar.google_event_id); } 
                    catch (e) { console.error("Error borrando Google:", e); }
                }

                if (reservaAEliminar?.ms_event_id && isOutlookLoggedIn) {
                    try { await deleteOutlookEvent(reservaAEliminar.ms_event_id); } 
                    catch (e) { console.error("Error borrando Outlook:", e); }
                }

                mostrarNotificacion("✨ ¡Reserva eliminada correctamente!");
            } else {
                mostrarNotificacion("❌ Error al eliminar reserva");
            }
        }
    };

    // --- 7. SINCRONIZACIÓN MASIVA ---
    const sincronizarReservasConGoogle = async () => {
        if (!isGoogleLoggedIn) return alert('Conéctate a Google primero');
        const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
        const pendientes = reservations.filter(r => r.rut_usuario === usuarioActivo.rut && !r.google_event_id && r.estado !== 'Bloqueada');

        if(pendientes.length === 0) return mostrarNotificacion("✅ Todo al día con Google");
        
        mostrarNotificacion(`⏳ Encontradas ${pendientes.length} reservas pendientes...`);
        await delay(1000);

        let count = 0;
        for (const r of pendientes) {
            try {
                const sala = salas.find(s => (s.id_sala || s.id) == r.id_sala);
                const eventData = {
                    summary: `Reserva: ${sala?.nombre_sala || 'Sala'}`,
                    location: sala?.ubicacion || 'UTalca',
                    start: { dateTime: `${moment(r.fecha).format('YYYY-MM-DD')}T${r.hora_inicio}`, timeZone: 'America/Santiago' },
                    end: { dateTime: `${moment(r.fecha).format('YYYY-MM-DD')}T${r.hora_fin}`, timeZone: 'America/Santiago' }
                };
                const res = await createGoogleEvent(eventData);
                await fetch(`http://localhost:3000/api/reservas/${r.id}`, {
                    method: 'PATCH',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ google_event_id: res.id })
                });
                count++;
            } catch(e) { console.error(e); }
        }
        
        if(count > 0) {
            mostrarNotificacion(`✅ Se sincronizaron ${count} reservas con Google`);
            await delay(2000);
            window.location.reload();
        } else {
            mostrarNotificacion("⚠️ No se pudieron sincronizar algunas reservas");
        }
    };

    const sincronizarReservasConOutlook = async () => {
        if (!isOutlookLoggedIn) return alert('Conéctate a Outlook primero');
        const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
        const pendientes = reservations.filter(r => r.rut_usuario === usuarioActivo.rut && !r.ms_event_id && r.estado !== 'Bloqueada');

        if(pendientes.length === 0) return mostrarNotificacion("✅ Todo al día con Outlook");

        mostrarNotificacion(`⏳ Encontradas ${pendientes.length} reservas pendientes...`);
        await delay(1000);

        let count = 0;
        for (const r of pendientes) {
            try {
                const sala = salas.find(s => (s.id_sala || s.id) == r.id_sala);
                const eventData = {
                    subject: `Reserva: ${sala?.nombre_sala || 'Sala'}`,
                    location: { displayName: sala?.ubicacion || 'UTalca' },
                    start: { dateTime: `${moment(r.fecha).format('YYYY-MM-DD')}T${r.hora_inicio}`, timeZone: 'America/Santiago' },
                    end: { dateTime: `${moment(r.fecha).format('YYYY-MM-DD')}T${r.hora_fin}`, timeZone: 'America/Santiago' }
                };
                const res = await createOutlookEvent(eventData);
                await fetch(`http://localhost:3000/api/reservas/${r.id}`, {
                    method: 'PATCH',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ ms_event_id: res.id })
                });
                count++;
            } catch(e) { console.error(e); }
        }

        if(count > 0) {
            mostrarNotificacion(`✅ Se sincronizaron ${count} reservas con Outlook`);
            await delay(2000);
            window.location.reload();
        } else {
            mostrarNotificacion("⚠️ No se pudieron sincronizar algunas reservas");
        }
    };

    // --- GESTIÓN NOTIFICACIONES ---
    const mostrarNotificacion = (msg) => {
        setNotificacion(msg);
        const nuevaNotif = { id: Date.now(), mensaje: msg, fecha: new Date(), leida: false };
        const nuevas = [nuevaNotif, ...historialNotificaciones]; // Nuevas arriba
        setHistorialNotificaciones(nuevas);
        localStorage.setItem('notificaciones', JSON.stringify(nuevas));
        setTimeout(() => setNotificacion(''), 4000);
    };

    const limpiarNotificaciones = () => {
        if (window.confirm('¿Borrar todas las notificaciones?')) {
            setHistorialNotificaciones([]);
            localStorage.removeItem('notificaciones');
        }
    };

    const marcarNotificacionesLeidas = () => {
        const actualizadas = historialNotificaciones.map(n => ({ ...n, leida: true }));
        setHistorialNotificaciones(actualizadas);
        localStorage.setItem('notificaciones', JSON.stringify(actualizadas));
    };

    // --- RENDERIZADO ---
    const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
    const esAdmin = usuarioActivo?.rol === 'admin';

    const reservasVisibles = reservations
        .filter(r => r.estado !== 'Cancelada')
        .map(reserva => {
            const rutReserva = String(reserva.rut_usuario || '');
            const rutUsuario = String(usuarioActivo?.rut || '');
            const esMia = rutReserva === rutUsuario;
            const esBloqueo = reserva.estado === 'Bloqueada';

            if (esBloqueo) {
                return {
                    ...reserva,
                    color: 'repeating-linear-gradient(45deg, #B91C1C, #B91C1C 10px, #991B1B 10px, #991B1B 20px)',
                    textColor: '#FFFFFF',
                    border: '2px solid #7F1D1D',
                    title: '⛔ EN MANTENCIÓN',
                    motivo: `🛠️ ${reserva.motivo}`,
                    esAjena: !esAdmin
                };
            }
            if (!esMia && !esAdmin) {
                return {
                    ...reserva,
                    motivo: 'Ocupado',
                    color: '#E5E7EB',
                    textColor: '#6B7280',
                    esAjena: true,
                    title: 'Ocupado'
                };
            }
            return { ...reserva, esAjena: false };
        });

    return (
        <div className="app-layout">
            <Sidebar
                salas={salas}
                reservations={reservasVisibles}
                isDarkMode={isDarkMode}
                setDarkMode={setDarkMode}
                historialNotificaciones={historialNotificaciones}
                onOpenHistory={() => setIsHistoryOpen(true)}
                isGoogleLoggedIn={isGoogleLoggedIn}
                googleLogin={googleLogin}
                googleLogout={googleLogout}
                isOutlookLoggedIn={isOutlookLoggedIn}
                outlookLogin={outlookLogin}
                outlookLogout={outlookLogout}
                onSyncWithGoogle={sincronizarReservasConGoogle}
                onSyncWithOutlook={sincronizarReservasConOutlook}
            />

            <main className="main-content">
                <header className="calendar-nav">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button onClick={irMesAnterior}><i className="fa-solid fa-chevron-left"></i></button>
                        <h2 style={{ minWidth: '200px', textAlign: 'center', textTransform: 'capitalize' }}>
                            {vista === 'mes' && moment(currentDate).format('MMMM YYYY')}
                            {vista === 'semana' && `Semana ${moment(currentDate).week()} - ${moment(currentDate).format('YYYY')}`}
                            {vista === 'dia' && moment(currentDate).format('D [de] MMMM')}
                        </h2>
                        <button onClick={irMesSiguiente}><i className="fa-solid fa-chevron-right"></i></button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div className="view-selector" style={{ display: 'flex', gap: '5px' }}>
                            <button onClick={() => setVista('mes')} style={{ padding: '5px 10px', borderRadius: '5px', border: 'none', cursor: 'pointer', backgroundColor: vista === 'mes' ? 'var(--primary-color)' : '#ddd', color: vista === 'mes' ? 'white' : 'black' }}>Mes</button>
                            <button onClick={() => setVista('semana')} style={{ padding: '5px 10px', borderRadius: '5px', border: 'none', cursor: 'pointer', backgroundColor: vista === 'semana' ? 'var(--primary-color)' : '#ddd', color: vista === 'semana' ? 'white' : 'black' }}>Semana</button>
                            <button onClick={() => setVista('dia')} style={{ padding: '5px 10px', borderRadius: '5px', border: 'none', cursor: 'pointer', backgroundColor: vista === 'dia' ? 'var(--primary-color)' : '#ddd', color: vista === 'dia' ? 'white' : 'black' }}>Día</button>
                        </div>

                        <NotificationPanel 
                            notificaciones={historialNotificaciones}
                            onLimpiar={limpiarNotificaciones}
                            onMarcarLeidas={marcarNotificacionesLeidas}
                        />
                    </div>
                </header>

                {(loadingSalas || loadingRes) ? (
                    <p style={{ textAlign: 'center', marginTop: '20px' }}>Cargando datos...</p>
                ) : (
                    <>
                        {vista === 'mes' && (
                            <>
                                <div className="calendar-weekdays">
                                    <div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div><div>Dom</div>
                                </div>
                                <CalendarGrid
                                    fecha={currentDate}
                                    reservas={reservasVisibles}
                                    salas={salas}
                                    coloresPastel={SALA_COLORES}
                                    onAbrirModalNuevo={handleAbrirNuevo}
                                    onAbrirModalEditar={handleAbrirEditar}
                                />
                            </>
                        )}
                        {vista === 'semana' && (
                            <CalendarWeek
                                fecha={currentDate}
                                reservas={reservasVisibles}
                                salas={salas}
                                onAbrirModalNuevo={handleAbrirNuevo}
                                onAbrirModalEditar={handleAbrirEditar}
                            />
                        )}
                        {vista === 'dia' && (
                            <CalendarDay
                                fecha={currentDate}
                                reservas={reservasVisibles}
                                salas={salas}
                                onAbrirModalNuevo={handleAbrirNuevo}
                                onAbrirModalEditar={handleAbrirEditar}
                            />
                        )}
                    </>
                )}
            </main>

            {modalConfig.isOpen && (
                <ModalReserva
                    data={modalConfig.data}
                    salas={salas}
                    onCerrar={() => setModalConfig({ isOpen: false, data: null })}
                    onGuardar={handleGuardarReserva}
                    onBorrar={handleBorrarReserva}
                />
            )}

            {isHistoryOpen && (
                <HistoryModal 
                    isOpen={isHistoryOpen} 
                    onClose={() => setIsHistoryOpen(false)} 
                    notificaciones={historialNotificaciones}
                    salas={salas}
                    reservas={esAdmin 
                        ? reservations 
                        : reservations.filter(r => 
                            String(r.rut_usuario) === String(usuarioActivo.rut) && r.estado !== 'Bloqueada'
                          )
                    }
                />
            )}

            <div id="notification-toast" className={`toast ${notificacion ? 'show' : ''}`}>
                <p id="notification-text">{notificacion}</p>
            </div>
        </div>
    );
}