import { fetchRoom, ApiError } from './api.js';
import { loadRoomSession, clearRoomSession } from './room-session.js';
import { renderQr } from './qr.js';
import { clearMessages, showDemoMessages } from './chat-view.js';

export const POLL_INTERVAL_MS = 3000;

const byId = id => document.getElementById(id);

let pollTimer = null;
let activeRoomId = null;
let renderedInviteCode = null;
let refreshing = false;

function setText(id, text) {
    byId(id).textContent = text;
}

function showRoomError(text) {
    const box = byId('roomError');
    box.textContent = text;
    box.hidden = !text;
}

function formatExpiry(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function renderInvite(inviteCode) {
    if (!inviteCode || inviteCode === renderedInviteCode) return;
    renderedInviteCode = inviteCode;

    const link = `${location.origin}/join/${inviteCode}`;
    setText('roomInviteCode', inviteCode);
    setText('roomHeaderCode', inviteCode);
    byId('roomInviteLink').value = link;
    renderQr(byId('roomQr'), link, `Kod QR zaproszenia do pokoju, kod ${inviteCode}`);
}

function renderState(state) {
    renderInvite(state.inviteCode);

    const count = state.participants.length;
    const names = state.participants.map(p => p.nick).join(', ');
    setText('roomParticipants', `Uczestnicy (${count}/${state.maxParticipants}): ${names}`);

    const expiry = formatExpiry(state.expiresAt);
    setText('roomExpires', expiry ? `Pokój wygasa: ${expiry}` : '');

    byId('roomInvite').hidden = count >= state.maxParticipants;
    byId('roomFullInfo').hidden = count < state.maxParticipants;
    showRoomError('');
}

async function refresh(roomId, session) {
    if (refreshing || activeRoomId !== roomId) return;
    refreshing = true;

    try {
        const state = await fetchRoom(roomId, session.token);
        if (activeRoomId !== roomId) return;
        renderState(state);
    } catch (error) {
        if (activeRoomId !== roomId) return;

        if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
            stopPolling();
            clearRoomSession(roomId);
            byId('roomInvite').hidden = true;
            showRoomError(error.status === 404
                ? 'Ten pokój wygasł albo już nie istnieje. Utwórz nowy pokój.'
                : 'Ta karta nie ma już dostępu do pokoju. Dołącz ponownie kodem zaproszenia.');
        } else {
            showRoomError(error instanceof ApiError ? error.message : 'Nie udało się odświeżyć pokoju.');
        }
    } finally {
        refreshing = false;
    }
}

function stopPolling() {
    if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
    }
}

async function copyInviteLink() {
    const input = byId('roomInviteLink');
    const status = byId('copyInviteStatus');
    let copied = false;

    try {
        await navigator.clipboard.writeText(input.value);
        copied = true;
    } catch (error) {
        try {
            input.focus();
            input.select();
            input.setSelectionRange(0, input.value.length);
            copied = document.execCommand('copy');
        } catch (fallbackError) {
            copied = false;
        }
    }

    status.textContent = copied ? 'Skopiowano link.' : 'Nie udało się skopiować. Zaznacz link i skopiuj go ręcznie.';
    status.hidden = false;
}

export function initRoom() {
    byId('copyInviteBtn')?.addEventListener('click', copyInviteLink);
}

export function enterRoom(roomId) {
    leaveRoom();

    const session = loadRoomSession(roomId);
    byId('roomNoAccess').hidden = Boolean(session);
    byId('roomView').hidden = !session;
    if (!session) return;

    activeRoomId = roomId;
    renderedInviteCode = null;
    setText('roomNickLabel', session.nick);
    setText('roomHeaderCode', session.inviteCode ?? '—');
    clearMessages();
    if (new URLSearchParams(location.search).get('demo') === '1') showDemoMessages(session.nick);
    setText('roomParticipants', 'Uczestnicy: ładowanie…');
    setText('roomExpires', '');
    byId('copyInviteStatus').hidden = true;
    byId('roomQr').replaceChildren();
    byId('roomInvite').hidden = false;
    byId('roomFullInfo').hidden = true;
    showRoomError('');

    renderInvite(session.inviteCode);

    refresh(roomId, session);
    pollTimer = setInterval(() => refresh(roomId, session), POLL_INTERVAL_MS);
}

export function leaveRoom() {
    stopPolling();
    activeRoomId = null;
    refreshing = false;
}
