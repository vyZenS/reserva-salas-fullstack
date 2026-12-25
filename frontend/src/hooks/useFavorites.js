import { useState, useEffect } from 'react';

export function useFavorites() {
    const [favoritos, setFavoritos] = useState([]); // Array de IDs [1, 2]
    const usuario = JSON.parse(localStorage.getItem('usuarioActivo'));

    // Cargar favoritos al inicio
    useEffect(() => {
        if (usuario?.rut) {
            fetch(`http://localhost:3000/api/favoritos/${usuario.rut}`)
                .then(res => res.json())
                .then(data => setFavoritos(data))
                .catch(err => console.error("Error cargando favoritos:", err));
        }
    }, []);

    // Función para dar Like/Dislike
    const toggleFavorite = async (idSala) => {
        if (!usuario) return;

        // Actualización optimista (Visualmente instantáneo)
        const esFav = favoritos.includes(idSala);
        let nuevosFavoritos;
        
        if (esFav) {
            nuevosFavoritos = favoritos.filter(id => id !== idSala);
        } else {
            nuevosFavoritos = [...favoritos, idSala];
        }
        setFavoritos(nuevosFavoritos);

        // Petición al backend
        try {
            await fetch('http://localhost:3000/api/favoritos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rut_usuario: usuario.rut, id_sala: idSala })
            });
        } catch (error) {
            console.error("Error guardando favorito", error);
            // Si falla, revertimos (opcional)
        }
    };

    return { favoritos, toggleFavorite };
}