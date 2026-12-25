import { useState, useEffect } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
// Asegúrate de que tu servicio tenga create, update y delete
import googleCalendarService from '../services/googleCalendarService';

export function useGoogleCalendar() {
    const [googleToken, setGoogleToken] = useState(localStorage.getItem('googleToken'));

    // Verificar expiración del token
    useEffect(() => {
        const expiresAt = localStorage.getItem('googleTokenExpiresAt');
        if (expiresAt && new Date().getTime() > expiresAt) {
            logout();
        }
    }, []);

    const login = useGoogleLogin({
        onSuccess: (tokenResponse) => {
            const { access_token, expires_in } = tokenResponse;
            const expiresAt = new Date().getTime() + expires_in * 1000;

            localStorage.setItem('googleToken', access_token);
            localStorage.setItem('googleTokenExpiresAt', expiresAt);
            setGoogleToken(access_token);
        },
        onError: (error) => console.log('Google Login falló:', error),
        scope: 'https://www.googleapis.com/auth/calendar' // Scope completo para leer/escribir/borrar
    });

    const logout = () => {
        localStorage.removeItem('googleToken');
        localStorage.removeItem('googleTokenExpiresAt');
        setGoogleToken(null);
    };

    // --- FUNCIONES QUE USAN EL SERVICIO ---

    const createEvent = async (eventData) => {
        if (!googleToken) throw new Error('No autenticado con Google');
        return await googleCalendarService.createGoogleCalendarEvent(googleToken, eventData);
    };

    const updateEvent = async (eventId, eventData) => {
        if (!googleToken) throw new Error('No autenticado con Google');
        // Aquí asumimos que ya actualizaste el servicio para tener updateGoogleCalendarEvent
        return await googleCalendarService.updateGoogleCalendarEvent(googleToken, eventId, eventData);
    };

    const deleteEvent = async (eventId) => {
        if (!googleToken) throw new Error('No autenticado con Google');
        // Aquí asumimos que ya actualizaste el servicio para tener deleteGoogleCalendarEvent
        return await googleCalendarService.deleteGoogleCalendarEvent(googleToken, eventId);
    };

    return { 
        isConnected: !!googleToken, 
        login, 
        logout, 
        createEvent, 
        deleteEvent, 
        updateEvent
    };
}