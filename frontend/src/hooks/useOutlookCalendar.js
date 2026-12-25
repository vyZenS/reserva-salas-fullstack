import { useState, useEffect } from 'react';
import * as outlookCalendarService from '../services/outlookCalendarService.js';

export function useOutlookCalendar() {
    const [accessToken, setAccessToken] = useState(sessionStorage.getItem('outlookAccessToken'));
    const [isConnected, setIsConnected] = useState(!!accessToken);

    useEffect(() => {
        const checkToken = async () => {
            if (!accessToken) return;
            try {
                const newToken = await outlookCalendarService.getToken();
                if (newToken) {
                    setAccessToken(newToken);
                    sessionStorage.setItem('outlookAccessToken', newToken);
                    setIsConnected(true);
                }
            } catch (error) {
                console.warn("⚠️ Token Outlook expirado:", error);
                sessionStorage.removeItem('outlookAccessToken');
                setAccessToken(null);
                setIsConnected(false);
            }
        };
        checkToken();
    }, []);

    const login = async () => {
        try {
            const token = await outlookCalendarService.signInAndGetToken();
            sessionStorage.setItem('outlookAccessToken', token);
            setAccessToken(token);
            setIsConnected(true);
            console.log("✅ Login Outlook exitoso");
        } catch (error) {
            console.error("❌ Error login Outlook:", error);
        }
    };

    const logout = async () => {
        try {
            await outlookCalendarService.signOut();
        } catch (error) {
            console.error("Error logout Outlook:", error);
        } finally {
            sessionStorage.removeItem('outlookAccessToken');
            setAccessToken(null);
            setIsConnected(false);
        }
    };

    const createEvent = async (eventData) => {
        if (!accessToken) throw new Error('No autenticado con Microsoft');
        
        console.log("📤 (Outlook) Creando evento:", eventData);
        const client = outlookCalendarService.getGraphClient(accessToken);
        // Usamos await para asegurar que la promesa se resuelva
        return await client.api('/me/events').post(eventData);
    };

    const updateEvent = async (eventId, eventData) => {
        if (!accessToken) throw new Error('No autenticado con Microsoft');
        
        console.log(`🔄 (Outlook) Actualizando ID: ${eventId}`);
        console.log("   Datos:", eventData);

        const client = outlookCalendarService.getGraphClient(accessToken);
        // PATCH es el método correcto para Graph API
        const response = await client.api(`/me/events/${eventId}`).patch(eventData);
        
        console.log("✅ (Outlook) Respuesta Actualización:", response);
        return response;
    };

    const deleteEvent = async (eventId) => {
        if (!accessToken) throw new Error('No autenticado con Microsoft');

        console.log(`🗑️ (Outlook) Eliminando ID: ${eventId}`);

        try {
            const client = outlookCalendarService.getGraphClient(accessToken);
            await client.api(`/me/events/${eventId}`).delete();
            console.log("✅ (Outlook) Evento eliminado correctamente.");
            return true;
        } catch (error) {
            // Manejo especial para errores comunes
            if (error.statusCode === 404 || error.code === 'ErrorItemNotFound') {
                console.warn("⚠️ El evento ya no existía en Outlook (404). Se asume borrado.");
                return true;
            }
            console.error("❌ (Outlook) Error al eliminar:", error);
            throw error;
        }
    };

    return {
        isConnected,
        login,
        logout,
        createEvent,
        updateEvent,
        deleteEvent
    };
}