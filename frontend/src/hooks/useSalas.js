// src/hooks/useSalas.js
import { useState, useEffect } from 'react';
// Importamos la función real que conecta a MySQL
import { fetchSalas } from '../services/reservationService';

export function useSalas() {
    const [salas, setSalas] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSalas()
            .then(data => {
                // Si data es null o undefined, usamos array vacío para evitar errores
                setSalas(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(err => {
                console.error("Error en useSalas:", err);
                setSalas([]);
                setLoading(false);
            });
    }, []);

    return { salas, loading };
}