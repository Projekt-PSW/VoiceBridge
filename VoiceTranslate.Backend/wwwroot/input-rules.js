export const MAX_NICK_LENGTH = 30;
export const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_LENGTH = 8;

export function validateNick(raw) {
    const nick = String(raw ?? '').trim();
    if (!nick) return { error: 'Podaj nick.' };
    if (nick.length > MAX_NICK_LENGTH) return { error: `Nick może mieć najwyżej ${MAX_NICK_LENGTH} znaków.` };
    return { nick };
}

export function normalizeInviteCode(input) {
    return String(input ?? '').replace(/[\s-]+/g, '').toUpperCase();
}

export function isValidInviteCode(code) {
    return code.length === INVITE_LENGTH && [...code].every(char => INVITE_ALPHABET.includes(char));
}

export function pickDefaultLanguage(codes, browserLanguage) {
    const preferred = String(browserLanguage ?? '').split('-')[0].toLowerCase();
    if (preferred && codes.includes(preferred)) return preferred;
    if (codes.includes('pl')) return 'pl';
    return codes[0] ?? '';
}
