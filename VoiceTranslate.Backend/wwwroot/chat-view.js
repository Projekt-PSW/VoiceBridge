const byId = id => document.getElementById(id);

export function addMessage(message) {
    const list = byId('chatMessages');
    const empty = byId('chatEmpty');
    if (!list) return null;
    if (empty) empty.hidden = true;

    const bubble = document.createElement('article');
    bubble.className = 'chat-bubble ' + (message.own ? 'chat-bubble-own' : 'chat-bubble-other');

    const meta = document.createElement('div');
    meta.className = 'chat-meta';
    meta.textContent = message.time ? `${message.nick} · ${message.time}` : message.nick;
    bubble.appendChild(meta);

    const original = document.createElement('p');
    original.className = 'chat-original';
    original.textContent = message.original;
    bubble.appendChild(original);

    if (message.translated) {
        const translated = document.createElement('p');
        translated.className = 'chat-translated';
        translated.textContent = message.translated;
        bubble.appendChild(translated);
    }

    list.appendChild(bubble);
    list.scrollTop = list.scrollHeight;
    return bubble;
}

export function clearMessages() {
    const list = byId('chatMessages');
    if (!list) return;
    list.querySelectorAll('.chat-bubble').forEach(bubble => bubble.remove());
    const empty = byId('chatEmpty');
    if (empty) empty.hidden = false;
}

export function showDemoMessages(ownNick) {
    addMessage({ nick: 'Rozmówca', own: false, time: '12:01', original: 'Hello, how are you today?', translated: 'Cześć, jak się dziś masz?' });
    addMessage({ nick: ownNick, own: true, time: '12:02', original: 'Dzień dobry, wszystko w porządku.', translated: 'Hello, everything is fine.' });
    addMessage({ nick: 'Rozmówca', own: false, time: '12:03', original: 'Could you repeat the last sentence? The connection on the train is quite bad and I did not hear the second half of it.', translated: 'Czy możesz powtórzyć ostatnie zdanie? Połączenie w pociągu jest dość słabe i nie usłyszałem drugiej połowy.' });
    addMessage({ nick: ownNick, own: true, time: '12:04', original: 'Oczywiście.', translated: 'Of course.' });
}
