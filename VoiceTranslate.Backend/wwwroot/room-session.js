const PREFIX = 'voicetranslate.room.';

const memory = new Map();

export function saveRoomSession(session) {
    memory.set(session.roomId, session);
    try {
        sessionStorage.setItem(PREFIX + session.roomId, JSON.stringify(session));
    } catch (error) {
        console.warn('Nie udało się zapisać danych pokoju w sessionStorage:', error);
    }
}

export function loadRoomSession(roomId) {
    try {
        const raw = sessionStorage.getItem(PREFIX + roomId);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.roomId === roomId && parsed.token) return parsed;
        }
    } catch (error) {
        console.warn('Nie udało się odczytać danych pokoju z sessionStorage:', error);
    }
    return memory.get(roomId) ?? null;
}

export function clearRoomSession(roomId) {
    memory.delete(roomId);
    try {
        sessionStorage.removeItem(PREFIX + roomId);
    } catch (error) {
    }
}
