// src/services/reservationService.js

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Obtener todas las reservas
export const fetchReservations = async () => {
    try {
        const response = await fetch(`${API_URL}/reservas`);
        if (!response.ok) throw new Error('Error al cargar reservas');
        return await response.json();
    } catch (error) {
        console.error("Error en fetchReservations:", error);
        return []; // Devuelve array vacío en caso de error para no romper la UI
    }
};

// Crear una nueva reserva
export const createReservation = async (reservationData) => {
    try {
        const response = await fetch(`${API_URL}/reservas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reservationData)
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error al crear reserva');
        }
        return await response.json();
    } catch (error) {
        throw error; // Re-lanzamos el error para que el componente lo muestre
    }
};

// Actualizar una reserva existente
export const updateReservation = async (id, updatedData) => {
    try {
        const response = await fetch(`${API_URL}/reservas/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        if (!response.ok) {
            // Lee el mensaje de error si lo hay
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error al actualizar reserva');
        }
        return await response.json();
    } catch (error) {
        throw error;
    }
};

// Eliminar una reserva
export const deleteReservation = async (id, rutSolicitante) => { // 1. Agregamos el parámetro rutSolicitante
    try {
        const response = await fetch(`${API_URL}/reservas/${id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }, // 2. Importante: agregar headers
            body: JSON.stringify({ rut_solicitante: rutSolicitante }) // 3. Enviamos el RUT en el body
        });
        if (!response.ok) throw new Error('Error al eliminar reserva');
        return true;
    } catch (error) {
        console.error("Error en deleteReservation:", error);
        return false;
    }
};

// Obtener salas (Lo movemos aquí también para tener todo centralizado)
export const fetchSalas = async () => {
    try {
        const response = await fetch(`${API_URL}/salas`);
        if (!response.ok) throw new Error('Error al cargar salas');
        return await response.json();
    } catch (error) {
        console.error("Error en fetchSalas:", error);
        return [];
    }
};