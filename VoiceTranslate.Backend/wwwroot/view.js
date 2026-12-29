export const startBtn = document.getElementById("startBtn");
export const stopBtn = document.getElementById("stopBtn");
export const clearBtn = document.getElementById("clearBtn");
export const copyBtn = document.getElementById("copyBtn");
export const output = document.getElementById("output");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const charCount = document.getElementById("charCount");
const languageSelect = document.getElementById("language");
const infoBox = document.getElementById("infoBox");

export function updateCount() {
    charCount.textContent = `${output.value.length} znaków`;
}

export function setStatus(text, listening = false) {
    statusText.textContent = text;
    statusDot.classList.toggle("active", listening);
}

export function setButtons(listening) {
    startBtn.disabled = listening;
    stopBtn.disabled = !listening;
}

export function renderHistory(history) {
    output.value = history
        .map(item => `[${item.timestamp}] ${item.content}`)
        .join("\n\n");

    output.scrollTop = output.scrollHeight;
    updateCount();
}

export function appendSystemMessage(text) {
    output.value += (output.value ? "\n\n" : "") + `[System] ${text}`;
}

export function getSelectedLanguage() {
    return languageSelect.value;
}

export function populateLanguageSelect(languages) {
    languageSelect.innerHTML = '';

    languages.forEach(lang => {
        const option = document.createElement('option');
        option.value = lang.code;
        option.textContent = lang.name;
        languageSelect.appendChild(option);
    });

    languageSelect.value = 'pl-PL';
}

export function showAudioFormat(description) {
    if (!infoBox) return;
    infoBox.appendChild(document.createElement("br"));
    const label = document.createElement("strong");
    label.textContent = "Format nagrywania: ";
    infoBox.appendChild(label);
    infoBox.appendChild(document.createTextNode(description));
}

export function showScreen(route) {
    const screens = {
        "home": document.getElementById("screen-home"),
        "join": document.getElementById("screen-join"),
        "room": document.getElementById("screen-room"),
        "not-found": document.getElementById("screen-not-found")
    };

    Object.entries(screens).forEach(([name, element]) => {
        if (element) element.hidden = name !== route.name;
    });

    if (route.name === "join") {
        document.getElementById("joinCode").textContent = route.params.code;
    }
    if (route.name === "room") {
        document.getElementById("roomId").textContent = route.params.roomId;
    }
}
