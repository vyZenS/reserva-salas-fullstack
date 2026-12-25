import React, { useState, useEffect } from 'react';
import moment from 'moment';

export default function ModalReserva({ data, salas, onCerrar, onGuardar, onBorrar }) {
    // 1. ESTADO INICIAL
    const [formData, setFormData] = useState({
        id: null,
        fecha: '',
        id_sala: '',
        hora_inicio: '09:00',
        hora_fin: '10:00',
        motivo: '',
        esNuevo: true,
        google_event_id: null,
        ms_event_id: null
    });
    
    const [esBloqueo, setEsBloqueo] = useState(false);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
    const esAdmin = usuarioActivo?.rol === 'admin';

    // 2. CARGAR DATOS AL ABRIR
    useEffect(() => {
        if (data) {
            console.log("🛠️ Modal Cargando Datos:", data);

            const tieneID = !!(data.id || data.id_reserva); 
            const esNuevoCalculado = data.esNuevo !== undefined ? data.esNuevo : !tieneID;

            setFormData({
                id: data.id || data.id_reserva || null,
                fecha: data.fecha ? moment(data.fecha).format('YYYY-MM-DD') : '',
                // Selecciona la sala de la reserva o la primera disponible
                id_sala: data.id_sala || (salas.length > 0 ? (salas[0].id_sala || salas[0].id) : ''),
                hora_inicio: data.hora_inicio ? data.hora_inicio.substring(0,5) : '09:00',
                hora_fin: data.hora_fin ? data.hora_fin.substring(0,5) : '10:00',
                motivo: data.motivo ? data.motivo.replace('🛠️ ', '') : '',
                esNuevo: esNuevoCalculado,
                
                // --- RESCATAR IDs EXTERNOS ---
                google_event_id: data.google_event_id, 
                ms_event_id: data.ms_event_id
            });

            setEsBloqueo(data.estado === 'Bloqueada');
            setError('');
        }
    }, [data, salas]);

    
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // 3. GUARDAR Y DEVOLVER DATOS
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validaciones básicas de hora
        if (formData.hora_inicio >= formData.hora_fin) {
            setError('La hora de inicio debe ser menor a la de fin');
            return;
        }

        setGuardando(true);

        const payloadFinal = {
            ...formData, // Esto incluye google_event_id y ms_event_id que guardamos en el estado
            
            estado: esBloqueo ? 'Bloqueada' : 'Confirmada',
            motivo: esBloqueo ? `[MANTENCIÓN] ${formData.motivo}` : formData.motivo,
            rut_usuario: usuarioActivo.rut,
            
            // Aseguramos estos campos críticos
            id: formData.id, 
            esNuevo: formData.esNuevo
        };

        console.log("📤 Modal Enviando a Dashboard:", payloadFinal);

        const errorDelServidor = await onGuardar(payloadFinal);
        
        if (errorDelServidor) {
             setError(errorDelServidor);
             setGuardando(false);
        }
    };

    // Lógica visual (Bloqueo/Edición)
    const rutReserva = data ? String(data.rut_usuario || '').trim() : '';
    const rutUsuario = usuarioActivo ? String(usuarioActivo.rut || '').trim() : '';
    const esMia = formData.esNuevo || (rutReserva === rutUsuario);
    const puedeEditar = esMia || esAdmin;

    if (!data) return null;

    return (
        <div className="modal-overlay visible" onClick={onCerrar}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <h3>{esBloqueo ? '🛑 Bloquear Espacio' : (formData.esNuevo ? 'Nueva Reserva' : 'Editar Reserva')}</h3>
                
                <form onSubmit={handleSubmit}>
                    <fieldset disabled={!puedeEditar} style={{ border: 'none', padding: 0 }}>
                        {/* SELECTOR SALA */}
                        <div className="form-group">
                            <label>Sala</label>
                            <select name="id_sala" value={formData.id_sala} onChange={handleChange} required>
                                {salas.map(s => (
                                    <option key={s.id_sala || s.id} value={s.id_sala || s.id}>
                                        {s.nombre_sala || s.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* FECHA */}
                        <div className="form-group">
                            <label>Fecha</label>
                            <input type="date" name="fecha" value={formData.fecha} onChange={handleChange} required />
                        </div>

                        {/* HORAS */}
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label>Inicio</label>
                                <input type="time" name="hora_inicio" value={formData.hora_inicio} onChange={handleChange} required />
                            </div>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label>Fin</label>
                                <input type="time" name="hora_fin" value={formData.hora_fin} onChange={handleChange} required />
                            </div>
                        </div>

                        {/* MOTIVO */}
                        <div className="form-group">
                            <label>Motivo</label>
                            <textarea 
                                name="motivo" 
                                value={formData.motivo} 
                                onChange={handleChange} 
                                rows="3" 
                                placeholder={esBloqueo ? "Ej: Reparación eléctrica..." : "Ej: Clase de estudio..."}
                            />
                        </div>

                        {/* CHECKBOX ADMIN */}
                        {esAdmin && (
                            <div style={{ margin: '15px 0', padding: '10px', background: '#fee2e2', borderRadius: '5px' }}>
                                <label style={{ color: '#991b1b', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input type="checkbox" checked={esBloqueo} onChange={e => setEsBloqueo(e.target.checked)} />
                                    Bloquear Sala (Mantención)
                                </label>
                            </div>
                        )}
                    </fieldset>

                    {!puedeEditar && (
                        <div className="alert alert-warning" style={{ marginTop: '10px', padding: '10px', background: '#fff3cd', color: '#856404', borderRadius: '5px' }}>
                            🔒 No puedes editar esta reserva porque pertenece a otro usuario.
                        </div>
                    )}

                    {error && <p className="error-message" style={{ color: '#dc3545', marginTop: '10px' }}>{error}</p>}

                    <div className="modal-actions" style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                        {/* Botón Eliminar/Cancelar */}
                        {!formData.esNuevo && puedeEditar && (
                            <button 
                                type="button" 
                                onClick={() => onBorrar(formData.id)} 
                                style={{ marginRight: 'auto', backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '6px', cursor: 'pointer' }}
                            >
                                {esBloqueo ? 'Desbloquear' : 'Cancelar Reserva'}
                            </button>
                        )}
                        
                        <button type="button" onClick={onCerrar} style={{ backgroundColor: '#6c757d', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '6px', cursor: 'pointer' }}>
                            Cerrar
                        </button>
                        
                        {puedeEditar && (
                            <button type="submit" disabled={guardando} style={{ backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '6px', cursor: 'pointer', opacity: guardando ? 0.7 : 1 }}>
                                {guardando ? 'Guardando...' : 'Guardar'}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}