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

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    // Función para validar el dominio del correo
    const validateEmailDomain = (email) => {
        const domain = email.split('@')[1]?.toLowerCase();
        return DOMAINS.includes(domain);
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        console.log('Intentando iniciar sesión con:', email, password);

        // Validar dominio del correo antes de mandar al backend
        if (!validateEmailDomain(email)) {
            setError('Solo se permiten correos institucionales @utalca.cl. Por favor, intenta con otro correo.');
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            console.log('Respuesta recibida:', response.status);

            const data = await response.json();

            if (response.ok) {
                console.log("Login exitoso:", data.usuario);
                localStorage.setItem('usuarioActivo', JSON.stringify(data.usuario));
                navigate('/dashboard');
            } else {
                setError(data.error || 'Error al iniciar sesión');
                console.log('Error en login:', data.error);
            }
        } catch (err) {
            console.error('Error de red:', err);
            setError('No se pudo conectar con el servidor.');
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <form onSubmit={handleSubmit}>
                    <h2><i className="fa-solid fa-right-to-bracket"></i> Iniciar Sesión</h2>

                    <div className="input-group">
                        <label htmlFor="email">Correo Institucional</label>
                        <input
                            type="email"
                            id="email"
                            placeholder="ejemplo@utalca.cl"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="password">Contraseña</label>
                        <input
                            type="password"
                            id="password"
                            placeholder="Escribe tu contraseña"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <p className="error-message">{error}</p>
                    <button type="submit" id="login-btn">Entrar</button>

                    <div className="register-link">
                        <Link to="/register">¿No tienes una cuenta? Regístrate</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Login;