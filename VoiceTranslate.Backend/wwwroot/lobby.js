import { createRoom, ApiError } from './api.js';
import { saveRoomSession } from './room-session.js';
import { navigate } from './router.js';
import { validateNick, normalizeInviteCode, isValidInviteCode } from './input-rules.js';
import { fillLanguageSelect } from './languages.js';

const byId = id => document.getElementById(id);

function showError(element, text) {
    element.textContent = text;
    element.hidden = !text;
}

export function populateRoomLanguages(languages) {
    fillLanguageSelect(byId('roomLanguage'), languages);
}

async function handleCreateRoom(event) {
    event.preventDefault();

    const errorBox = byId('createRoomError');
    const button = byId('createRoomBtn');
    const language = byId('roomLanguage').value;
    const { nick, error } = validateNick(byId('roomNick').value);

    if (error) return showError(errorBox, error);
    if (!language) return showError(errorBox, 'Wybierz język. Lista języków jeszcze się nie załadowała.');

    showError(errorBox, '');
    button.disabled = true;

    try {
        const room = await createRoom(nick, language);

        saveRoomSession({
            roomId: room.roomId,
            inviteCode: room.inviteCode,
            participantId: room.participantId,
            token: room.participantToken,
            nick,
            language,
            maxParticipants: room.maxParticipants,
            expiresAt: room.expiresAt
        });

        navigate(`/room/${room.roomId}`);
    } catch (err) {
        showError(errorBox, err instanceof ApiError ? err.message : 'Nie udało się utworzyć pokoju.');
    } finally {
        button.disabled = false;
    }
}

function handleJoinByCode(event) {
    event.preventDefault();

    const errorBox = byId('joinCodeError');
    const code = normalizeInviteCode(byId('joinCodeInput').value);

    if (!isValidInviteCode(code)) {
        return showError(errorBox, 'Kod ma 8 znaków: litery i cyfry (bez 0, 1, I i O).');
    }

    showError(errorBox, '');
    navigate(`/join/${code}`);
}

export function initLobby() {
    byId('createRoomForm')?.addEventListener('submit', handleCreateRoom);
    byId('joinByCodeForm')?.addEventListener('submit', handleJoinByCode);
}
