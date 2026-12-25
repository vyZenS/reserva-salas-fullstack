import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

export default function AdminSpaces() {
    const [salas, setSalas] = useState([]);
    const [modoEdicion, setModoEdicion] = useState(false);
    const [salaActual, setSalaActual] = useState({
        id: null,
        nombre_sala: '',
        capacidad: 0,
        ubicacion: '',
        equipamiento: '',
        foto_url: ''
    });
    const [mensaje, setMensaje] = useState('');

    // Cargar salas al inicio
    useEffect(() => {
        cargarSalas();
    }, []);

    const cargarSalas = async () => {
        try {
            const res = await axios.get('http://localhost:3000/api/salas');
            setSalas(res.data);
        } catch (error) {
            console.error("Error cargando salas", error);
        }
    };

    const handleChange = (e) => {
        setSalaActual({ ...salaActual, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (modoEdicion) {
                // EDITAR
                await axios.put(`http://localhost:3000/api/salas/${salaActual.id_sala || salaActual.id}`, {
                    ...salaActual,
                    id_estado: 1 // Por defecto disponible al editar
                });
                setMensaje('Sala actualizada correctamente');
            } else {
                // CREAR
                await axios.post('http://localhost:3000/api/salas', salaActual);
                setMensaje('Sala creada correctamente');
            }
            
            // Resetear form y recargar lista
            setSalaActual({ id: null, nombre_sala: '', capacidad: 0, ubicacion: '', equipamiento: '', foto_url: '' });
            setModoEdicion(false);
            cargarSalas();
            setTimeout(() => setMensaje(''), 3000);

        } catch (error) {
            console.error("Error guardando sala", error);
            setMensaje('Error al guardar. Revisa la consola.');
        }
    };

    const handleEditar = (sala) => {
        setSalaActual(sala);
        setModoEdicion(true);
    };

    const handleEliminar = async (id) => {
        if (!window.confirm("¿Seguro que quieres eliminar esta sala? Se borrarán todas sus reservas.")) return;
        
        try {
            await axios.delete(`http://localhost:3000/api/salas/${id}`);
            cargarSalas(); // Recargar lista
        } catch (error) {
            console.error("Error eliminando", error);
            alert("Error al eliminar. Revisa que el servidor esté corriendo.");
        }
    };

    const handleCancelar = () => {
        setSalaActual({ id: null, nombre_sala: '', capacidad: 0, ubicacion: '', equipamiento: '', foto_url: '' });
        setModoEdicion(false);
    };

    return (
        <div style={{ 
            padding: '40px', 
            backgroundColor: 'var(--bg-color)', 
            minHeight: '100vh',
            color: 'var(--text-color-primary)' 
        }}>
            <header style={{ 
                marginBottom: '20px', 
                borderBottom: '1px solid #eee', 
                paddingBottom: '10px',
                display: 'flex',        
                justifyContent: 'space-between', 
                alignItems: 'center'
            }}>
                <h1 style={{ color: 'var(--primary-color)', margin: 0 }}>Gestión de Espacios (Admin)</h1>
                
                <Link 
                    to="/dashboard" 
                    style={{
                        textDecoration: 'none',
                        backgroundColor: '#6c757d',
                        color: 'white',
                        padding: '8px 15px',
                        borderRadius: '5px',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                    }}
                >
                    ⬅ Volver al Dashboard
                </Link>
            </header>

            {mensaje && <div className="alert alert-success" style={{ padding: '10px', backgroundColor: '#dcfce7', color: '#166534', marginBottom: '15px', borderRadius: '5px' }}>{mensaje}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
                
                {/* FORMULARIO */}
                <div style={{ backgroundColor: 'var(--card-bg-color)', padding: '20px', borderRadius: '10px', boxShadow: 'var(--shadow)', height: 'fit-content' }}>
                    <h3>{modoEdicion ? 'Editar Sala' : 'Nueva Sala'}</h3>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Nombre Sala</label>
                            <input type="text" name="nombre_sala" value={salaActual.nombre_sala} onChange={handleChange} required className="form-control" style={{width: '100%', padding: '8px', marginBottom: '10px'}} />
                        </div>
                        <div className="form-group">
                            <label>Capacidad</label>
                            <input type="number" name="capacidad" value={salaActual.capacidad} onChange={handleChange} required style={{width: '100%', padding: '8px', marginBottom: '10px'}} />
                        </div>
                        <div className="form-group">
                            <label>Ubicación</label>
                            <input type="text" name="ubicacion" value={salaActual.ubicacion} onChange={handleChange} required style={{width: '100%', padding: '8px', marginBottom: '10px'}} />
                        </div>
                        <div className="form-group">
                            <label>Equipamiento</label>
                            <textarea name="equipamiento" value={salaActual.equipamiento} onChange={handleChange} rows="3" style={{width: '100%', padding: '8px', marginBottom: '10px'}} placeholder="Proyector, Aire Acondicionado..." />
                        </div>
                        <div className="form-group">
                            <label>URL Foto (Opcional)</label>
                            <input type="text" name="foto_url" value={salaActual.foto_url} onChange={handleChange} style={{width: '100%', padding: '8px', marginBottom: '10px'}} placeholder="https://..." />
                        </div>

                        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                            <button type="submit" style={{ flex: 1, backgroundColor: 'var(--primary-color)', color: 'white', padding: '10px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
                                {modoEdicion ? 'Actualizar' : 'Crear'}
                            </button>
                            {modoEdicion && (
                                <button type="button" onClick={handleCancelar} style={{ flex: 1, backgroundColor: '#6c757d', color: 'white', padding: '10px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* LISTA DE SALAS */}
                <div style={{ backgroundColor: 'var(--card-bg-color)', padding: '20px', borderRadius: '10px', boxShadow: 'var(--shadow)' }}>
                    <h3>Salas Existentes</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                                    <th style={{ padding: '10px' }}>Nombre</th>
                                    <th style={{ padding: '10px' }}>Cap.</th>
                                    <th style={{ padding: '10px' }}>Ubicación</th>
                                    <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {salas.map(sala => (
                                    <tr key={sala.id_sala || sala.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '10px' }}>{sala.nombre_sala || sala.nombre}</td>
                                        <td style={{ padding: '10px' }}>{sala.capacidad}</td>
                                        <td style={{ padding: '10px' }}>{sala.ubicacion}</td>
                                        <td style={{ padding: '10px', textAlign: 'right', display: 'flex', gap: '5px', justifyContent: 'flex-end' }}>
                                            <button 
                                                onClick={() => handleEditar(sala)}
                                                style={{ backgroundColor: '#fbbf24', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                                title="Editar"
                                            >
                                                ✏️
                                            </button>
                                            <button 
                                                onClick={() => handleEliminar(sala.id_sala || sala.id)}
                                                style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                                title="Eliminar"
                                            >
                                                🗑️
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}