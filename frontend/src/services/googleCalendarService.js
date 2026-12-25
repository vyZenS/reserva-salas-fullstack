const GOOGLE_CALENDAR_API_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

// CREAR EVENTO
async function createGoogleCalendarEvent(token, eventData) {
    try {
        const response = await fetch(GOOGLE_CALENDAR_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(eventData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Error al crear evento Google');
        }
        return await response.json();
    } catch (error) {
        console.error('Google Service Error (Create):', error);
        throw error;
    }
}

// ACTUALIZAR EVENTO
async function updateGoogleCalendarEvent(token, eventId, eventData) {
    try {
        const response = await fetch(`${GOOGLE_CALENDAR_API_URL}/${eventId}`, {
            method: 'PUT', // Google suele usar PUT para update completo
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(eventData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Error al actualizar evento Google');
        }
        return await response.json();
    } catch (error) {
        console.error('Google Service Error (Update):', error);
        throw error;
    }
}

// ELIMINAR EVENTO
async function deleteGoogleCalendarEvent(token, eventId) {
    try {
        const response = await fetch(`${GOOGLE_CALENDAR_API_URL}/${eventId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok && response.status !== 204) { // 204 = No Content (Éxito en delete)
            const error = await response.json();
            throw new Error(error.error?.message || 'Error al eliminar evento Google');
        }
        return true;
    } catch (error) {
        console.error('Google Service Error (Delete):', error);
        throw error;
    }
}

export default { 
    createGoogleCalendarEvent, 
    updateGoogleCalendarEvent, 
    deleteGoogleCalendarEvent 
};