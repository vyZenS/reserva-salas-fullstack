import { useState, useEffect, useCallback } from 'react';
// Importamos los servicios de tus compañeros
import {
    fetchReservations,
    createReservation,
    updateReservation, 
    deleteReservation
} from '../services/reservationService';

export function useReservations() {
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Cargar reservas
    const loadReservations = useCallback(async () => {
        setLoading(true);
        try {
            const data = await fetchReservations();
            
            const formattedData = data.map(reserva => ({
                ...reserva,
                // Convertimos fechas para el calendario
                start: new Date(`${reserva.fecha.split('T')[0]}T${reserva.hora_inicio}`),
                end: new Date(`${reserva.fecha.split('T')[0]}T${reserva.hora_fin}`),
                title: reserva.motivo || 'Reservado'
            }));
            
            setReservations(formattedData);
            setError(null);
        } catch (err) {
            console.error("Error cargando reservas:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadReservations();
    }, [loadReservations]);

    // Crear reserva (AQUÍ ASEGURAMOS EL RUT)
    const addReservation = async (reservationData) => {
        try {
            const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
            
            const datosFinales = {
                ...reservationData,
                rut_usuario: usuarioActivo.rut 
            };

            console.log("📤 (Hook) Enviando datos al servicio:", datosFinales);

            // --- CORRECCIÓN CLAVE AQUÍ ABAJO ---
            // 1. Capturamos la respuesta del servicio (que trae el ID de MySQL)
            const response = await createReservation(datosFinales);
            
            console.log("📥 (Hook) Respuesta del servicio:", response); // <--- MIRA ESTO EN CONSOLA

            // 2. Recargamos la lista para que aparezca en el calendario
            await loadReservations();
            
            // 3. RETORNAMOS EL ID. Si response.id existe, lo pasamos.
            return { success: true, id: response.id }; 
            // -----------------------------------

        } catch (err) {
            console.error("❌ (Hook) Error:", err);
            return { success: false, error: err.message };
        }
    };

    // Editar reserva
    const editReservation = async (id, reservationData) => {
        console.log("✏️ Editando reserva ID:", id);
        try {
            await updateReservation(id, reservationData);
            await loadReservations();
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    };

    // --- SOFT DELETE ---
    const removeReservation = async (id) => {
        setLoading(true);
        try {
            // 1. Obtenemos el usuario activo para sacar su RUT
            const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
            const rutSolicitante = usuarioActivo ? usuarioActivo.rut : null;

            // 2. ELIMINAMOS LA LÓGICA ANTIGUA (el if/else que usaba updateReservation)
            // Y llamamos directamente a la función de borrar actualizada
            const success = await deleteReservation(id, rutSolicitante);

            if (success) {
                await loadReservations();
                return true;
            } else {
                return false;
            }
        } catch (err) {
            console.error("Error al cancelar:", err);
            return false;
        } finally {
            setLoading(false);
        }
    };

    return {
        reservations,
        loading,
        error,
        addReservation,
        editReservation,
        removeReservation,
        refreshReservations: loadReservations
    };
}