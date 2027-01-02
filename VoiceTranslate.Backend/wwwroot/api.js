let currentSessionId = null;

export function getSessionId() {
    return currentSessionId;
}

export async function startNewSession() {
    try {
        const response = await fetch('/api/transcription/start-session');
        if (!response.ok) throw new Error('Nie udało się utworzyć sesji na serwerze.');

        const data = await response.json();
        currentSessionId = data.sessionId;
        console.log("Inicjalizacja sesji udana. ID sesji:", currentSessionId);
    } catch (error) {
        console.error("Krytyczny błąd podczas tworzenia sesji:", error);
    }
}

export async function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

export async function sendToBackend(base64Audio, languageCode, audioFormat) {
    console.log("Wysyłanie danych do backendu... Język:", languageCode);
    const offset = new Date().getTimezoneOffset();

    try {
        const response = await fetch('/api/transcription/process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                AudioContent: base64Audio,
                LanguageCode: languageCode,
                SessionId: currentSessionId,
                TimezoneOffset: offset, 
                AudioEncoding: audioFormat.encoding,
                SampleRateHertz: audioFormat.sampleRateHertz
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error("Serwer zwrócił błąd:", response.status, errText);
            return `Błąd serwera: ${response.status}`;
        }

        const data = await response.json();
        return data.text;
    } catch (error) {
        console.error("Błąd sieci/fetch:", error);
        return "Błąd połączenia: " + error.message;
    }
}

export async function fetchSessionHistory() {
    if (!currentSessionId) return [];
    try {
        const response = await fetch(`/api/transcription/session-history/${currentSessionId}`);
        if (!response.ok) return [];
        return await response.json();
    } catch (error) {
        console.error("Nie udało się pobrać historii sesji:", error);
        return [];
    }
}

export async function fetchSupportedLanguages() {
    const response = await fetch('/api/transcription/supported-languages');
    if (!response.ok) throw new Error('Błąd API');
    return await response.json();
}

export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

async function requestJson(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch (error) {
        console.error('Błąd sieci:', error);
        throw new ApiError(0, 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.');
    }

    let data = null;
    try {
        data = await response.json();
    } catch (error) {
        console.error('Błąd parsowania JSON:', error);
    }

    if (!response.ok) {
        throw new ApiError(response.status, (data && data.message) || `Błąd serwera (${response.status}).`);
    }
    return data;
}

function postJson(url, body) {
    return requestJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
}

export function createRoom(nick, language) {
    return postJson('/api/rooms', { nick, language });
}

export function joinRoom(inviteCode, nick, language) {
    return postJson('/api/rooms/join', { inviteCode, nick, language });
}

export function fetchRoom(roomId, token) {
    return requestJson(`/api/rooms/${encodeURIComponent(roomId)}`, {
        headers: { 'X-Participant-Token': token }
    });
}
