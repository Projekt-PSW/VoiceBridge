import { loadRoomSession } from './room-session.js';

const byId = id => document.getElementById(id);

export function enterRoom(roomId) {
    const session = loadRoomSession(roomId);

    byId('roomNoAccess').hidden = Boolean(session);
    byId('roomView').hidden = !session;

    if (session) {
        byId('roomInviteCode').textContent = session.inviteCode || '—';
        byId('roomNickLabel').textContent = session.nick;
    }
}
