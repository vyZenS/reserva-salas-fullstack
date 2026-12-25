import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Profile() {
    const navigate = useNavigate();
    const [usuario, setUsuario] = useState({
        rut: '',
        nombre: '',
        apellido1: '',
        email: '',
        rol: '',
        foto_perfil: null // Aquí guardaremos la cadena base64
    });
    const [preview, setPreview] = useState(null); // Para mostrar la foto antes de guardar
    const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });
    const [loading, setLoading] = useState(false);

    // Cargar datos del usuario
    useEffect(() => {
        const datosLocal = localStorage.getItem('usuarioActivo');
        if (datosLocal) {
            const parsed = JSON.parse(datosLocal);
            setUsuario(prev => ({ ...prev, ...parsed }));
            
            // Si ya tenía foto guardada, la mostramos
            if (parsed.foto_perfil) {
                setPreview(parsed.foto_perfil);
            }
        } else {
            navigate('/');
        }
    }, [navigate]);

    // Manejar subida de foto
    const handleFotoChange = (e) => {
        const file = e.target.files[0];
        
        if (file) {
            // 1. Validación de Formato
            const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
            if (!validTypes.includes(file.type)) {
                setMensaje({ tipo: 'error', texto: 'Solo se permiten archivos JPG o PNG.' });
                return;
            }

            // 2. Validación de Tamaño (ej. máx 2MB)
            if (file.size > 2 * 1024 * 1024) {
                setMensaje({ tipo: 'error', texto: 'La imagen no debe pesar más de 2MB.' });
                return;
            }

            // 3. Convertir a Base64 para previsualizar y guardar
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result); // Muestra la imagen inmediatamente
                setUsuario(prev => ({ ...prev, foto_perfil: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMensaje({ tipo: '', texto: '' });

        try {
            // Enviamos al backend (Asegúrate de tener esta ruta en server.js)
            // Usamos el RUT como identificador
            await axios.put(`http://localhost:3000/api/usuarios/${usuario.rut}`, {
                email: usuario.email,
                foto_perfil: usuario.foto_perfil,
                nombre: usuario.nombre
                // Aquí podrías enviar las notificaciones también si las implementas en BD
            });

            // Actualizamos el localStorage para que el Sidebar y Dashboard vean la foto nueva
            localStorage.setItem('usuarioActivo', JSON.stringify(usuario));
            
            setMensaje({ tipo: 'success', texto: 'Cambios guardados correctamente.' });
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1500);
        } catch (error) {
            console.error(error);
            setMensaje({ tipo: 'error', texto: 'Error al guardar los cambios en el servidor.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ 
            padding: '40px', 
            backgroundColor: 'var(--bg-color)', 
            minHeight: '100vh',
            color: 'var(--text-color-primary)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center' // Centramos todo el perfil
        }}>
            <header className="top-bar" style={{ width: '100%', maxWidth: '600px', marginBottom: '20px' }}>
                <h1 style={{ textAlign: 'center' }}>Mi Perfil</h1>
            </header>

            <div className="profile-container" style={{ maxWidth: '600px', margin: '20px auto', padding: '20px', backgroundColor: 'var(--card-bg-color)', borderRadius: '12px', boxShadow: 'var(--shadow)' }}>
                
                {mensaje.texto && (
                    <div className={`alert ${mensaje.tipo === 'error' ? 'alert-danger' : 'alert-success'}`} style={{ padding: '10px', marginBottom: '15px', borderRadius: '5px', backgroundColor: mensaje.tipo === 'error' ? '#fee2e2' : '#dcfce7', color: mensaje.tipo === 'error' ? '#991b1b' : '#166534' }}>
                        {mensaje.texto}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    
                    {/* SECCIÓN DE FOTO */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '30px' }}>
                        <div style={{ 
                            width: '150px', 
                            height: '150px', 
                            borderRadius: '50%', 
                            overflow: 'hidden', 
                            border: '4px solid var(--primary-color)',
                            marginBottom: '15px',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            backgroundColor: '#eee'
                        }}>
                            {preview ? (
                                <img src={preview} alt="Perfil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <span style={{ fontSize: '3rem', color: '#ccc' }}>📷</span>
                            )}
                        </div>
                        
                        <label htmlFor="foto-upload" className="btn-secondary" style={{ width: 'auto', cursor: 'pointer' }}>
                            Cambiar Foto
                        </label>
                        <input 
                            id="foto-upload" 
                            type="file" 
                            accept="image/png, image/jpeg, image/jpg" 
                            onChange={handleFotoChange} 
                            style={{ display: 'none' }} 
                        />
                        <small style={{ marginTop: '5px', color: 'var(--text-color-secondary)' }}>
                            Formato JPG o PNG, Máx 2MB.
                        </small>
                    </div>

                    <div className="form-group">
                        <label>Nombre Completo</label>
                        <input 
                            type="text" 
                            value={usuario.nombre || ''} 
                            // 1. Agregamos el onChange para que el usuario pueda escribir
                            onChange={(e) => setUsuario({...usuario, nombre: e.target.value})}
                            style={{ 
                                backgroundColor: 'var(--bg-color)', 
                                color: 'var(--text-color-primary)',
                                border: '1px solid var(--border-color)',
                                padding: '10px',
                                borderRadius: '5px'
                            }}
                        />
                    </div>

                    {/* CAMPOS DE TEXTO (SOLO LECTURA) */}
                    <div className="form-group">
                        <label>Correo Institucional</label>
                        <input 
                            type="email" 
                            value={usuario.email} 
                            disabled 
                            style={{ backgroundColor: '#f0f0f0', cursor: 'not-allowed' }}
                        />
                    </div>

                    <div className="form-group">
                        <label>Rol</label>
                        <input 
                            type="text" 
                            value={usuario.rol} 
                            disabled 
                            style={{ backgroundColor: '#f0f0f0', cursor: 'not-allowed' }}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '15px', marginTop: '20px' }}>
    
                        {/* 1. BOTÓN CANCELAR (Gris) */}
                        <button 
                            type="button" 
                            onClick={() => navigate('/dashboard')}
                            style={{ 
                                flex: 1,
                                padding: '12px', 
                                backgroundColor: '#6c757d', // Gris secundario
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '8px', 
                                fontSize: '1rem',
                                cursor: 'pointer'
                            }}
                        >
                            Cancelar
                        </button>

                        {/* 2. BOTÓN GUARDAR (Tu botón original, ajustado) */}
                        <button 
                            type="submit" 
                            disabled={loading}
                            style={{ 
                                flex: 1,
                                padding: '12px', 
                                backgroundColor: 'var(--primary-color)', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '8px', 
                                fontSize: '1rem',
                                cursor: loading ? 'wait' : 'pointer',
                                opacity: loading ? 0.7 : 1
                            }}
                        >
                            {loading ? 'Guardando...' : 'Guardar Cambios'}
                        </button>

                    </div>
                </form>
            </div>
        </div>
    );
}

export default Profile;