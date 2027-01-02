import { joinRoom, ApiError } from './api.js';
import { saveRoomSession } from './room-session.js';
import { navigate } from './router.js';
import { validateNick, isValidInviteCode } from './input-rules.js';
import { ensureLanguages, fillLanguageSelect } from './languages.js';

const byId = id => document.getElementById(id);

let currentCode = '';

function showError(text) {
    const box = byId('joinRoomError');
    box.textContent = text;
    box.hidden = !text;
}

export function describeJoinError(error) {
    if (!(error instanceof ApiError)) return 'Nie udało się dołączyć do pokoju.';
    if (error.status === 404) return 'Nie znaleziono pokoju z tym kodem. Sprawdź kod albo poproś o nowe zaproszenie. Pokój mógł też wygasnąć.';
    if (error.status === 409) return 'Ten pokój jest już pełny, nie ma w nim wolnego miejsca.';
    return error.message;
}

async function loadLanguageList() {
    try {
        fillLanguageSelect(byId('joinLanguage'), await ensureLanguages());
        return true;
    } catch (error) {
        console.error('Nie udało się załadować języków:', error);
        return false;
    }
}

async function handleSubmit(event) {
    event.preventDefault();

    const button = byId('joinRoomBtn');
    const { nick, error } = validateNick(byId('joinNick').value);
    if (error) return showError(error);

    button.disabled = true;
    showError('');

    try {
        if (!byId('joinLanguage').value && !(await loadLanguageList())) {
            return showError('Nie udało się załadować listy języków. Sprawdź internet i spróbuj ponownie.');
        }
        const language = byId('joinLanguage').value;

        const room = await joinRoom(currentCode, nick, language);

        saveRoomSession({
            roomId: room.roomId,
            inviteCode: currentCode,
            participantId: room.participantId,
            token: room.participantToken,
            nick,
            language,
            maxParticipants: room.maxParticipants,
            expiresAt: room.expiresAt
        });

        navigate(`/room/${room.roomId}`);
    } catch (err) {
        showError(describeJoinError(err));
    } finally {
        button.disabled = false;
    }
}

export function initJoin() {
    byId('joinRoomForm')?.addEventListener('submit', handleSubmit);
}

export function enterJoin(code) {
    currentCode = code;
    byId('joinCode').textContent = code;
    showError('');

    const valid = isValidInviteCode(code);
    byId('joinRoomForm').hidden = !valid;
    if (!valid) {
        showError('Ten kod zaproszenia jest niepoprawny. Kod ma 8 znaków: litery i cyfry (bez 0, 1, I i O).');
        return;
    }

    loadLanguageList();
}
