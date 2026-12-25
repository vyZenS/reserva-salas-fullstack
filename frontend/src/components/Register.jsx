import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

// Dominios permitidos
const DOMAINS = [
    'utalca.cl',
    'alumnos.utalca.cl',
    'gmail.com', // Para pruebas
    'outlook.com', // Para pruebas
    'demo.local' // Cuentas de demostración local
];

function Register() {
    const [rut, setRut] = useState('');
    const [nombre, setNombre] = useState('');
    const [rol, setRol] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!nombre.trim()) {
            setError("El nombre completo es obligatorio");
            return;
        }
        if (!rol) {
            setError('Debe seleccionar un rol.');
            return;
        }
        // Tus validaciones originales
        if (password !== confirmPassword) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        const emailLower = email.toLowerCase();

        const emailDomain = emailLower.split('@')[1]?.toLowerCase();

        if (!DOMAINS.includes(emailDomain)) {
            setError('El correo institucional debe terminar en @utalca.cl o @alumnos.utalca.cl.');
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/registro', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rut: rut, // Enviamos el nuevo campo RUT
                    nombre: nombre,
                    email: email,
                    password: password,
                    rol: rol
                })
            });

            const data = await response.json();

            if (response.ok) {
                alert("¡Registro exitoso! Ahora puedes iniciar sesión.");
                navigate('/');
            } else {
                // Mostramos el error que nos devolvió el backend (ej: RUT duplicado)
                setError(data.error || 'Error al registrarse');
            }
        } catch (error) {
            console.error('Error de red:', error);
            setError('No se pudo conectar con el servidor.');
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <form onSubmit={handleSubmit}>
                    <h2><i className="fa-solid fa-user-plus"></i> Registrarse</h2>


                    <div className="input-group">
                        <label htmlFor="reg-rut">RUT (sin puntos ni guión)</label>
                        <input 
                            type="number" 
                            id="reg-rut" 
                            placeholder="Ej: 12345678" 
                            required 
                            value={rut}
                            onChange={(e) => setRut(e.target.value)}
                        />
                    </div>
                    {/* --- NUEVO CAMPO: NOMBRE COMPLETO --- */}
                    <div className="input-group">
                        <label htmlFor="reg-nombre">Nombre Completo</label>
                        <input 
                            type="text" 
                            id="reg-nombre" 
                            placeholder="Ej: Juan Pérez" 
                            required 
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                        />
                    </div>

                     {/* --- NUEVO CAMPO: ROL --- */}
                     <div className="input-group">
                        <label htmlFor="reg-rol">Rol</label>
                        <select 
                            id="reg-rol" 
                            required 
                            value={rol}
                            onChange={(e) => setRol(e.target.value)}
                            style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color-primary)'}}
                        >
                            <option value="">Seleccione un rol...</option>
                            <option value="estudiante">Estudiante</option>
                            <option value="profesor">Profesor</option>
                            <option value="personal">Personal Administrativo</option>
                            {/* Opcional: Podrías ocultar 'Administrador' en un registro público real */}
                            <option value="admin">Administrador (Prueba)</option> 
                        </select>
                    </div>
         
                    <div className="input-group">
                        <label htmlFor="reg-email">Correo Institucional</label>
                        <input type="email" id="reg-email" placeholder="ejemplo@utalca.cl" required 
                               value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="input-group">
                        <label htmlFor="reg-pass">Contraseña</label>
                        <input type="password" id="reg-pass" placeholder="Crea tu contraseña" required 
                               value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                    <div className="input-group">
                        <label htmlFor="reg-confirm">Confirmar Contraseña</label>
                        <input type="password" id="reg-confirm" placeholder="Repite tu contraseña" required 
                               value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    </div>

                    <p className="error-message">{error}</p>
                    <button type="submit" id="register-btn">Registrarse</button>

                    <div className="register-link">
                        <Link to="/">¿Ya tienes una cuenta? Inicia sesión</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Register;