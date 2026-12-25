import { getSessionId, startNewSession, blobToBase64, sendToBackend, fetchSessionHistory, fetchSupportedLanguages } from './api.js';
import { audioSupport, AudioRecorder } from './recorder.js';
import { describeAudioSupport } from './audio-format.js';
import {
    startBtn, stopBtn, clearBtn, copyBtn, output,
    updateCount, setStatus, setButtons, renderHistory, appendSystemMessage,
    getSelectedLanguage, populateLanguageSelect, showAudioFormat
} from './view.js';

async function refreshChatFromSession() {
    const history = await fetchSessionHistory();
    renderHistory(history);
}

async function handleRecordingResult(audioBlob, audioFormat) {
    setStatus("Przetwarzanie...", true);

    try {
        const base64 = await blobToBase64(audioBlob);

        const resultText = await sendToBackend(base64, getSelectedLanguage(), audioFormat);

        if (resultText && resultText.startsWith("Błąd")) {
            appendSystemMessage(resultText);
            setStatus("Błąd przetwarzania");
            return;
        }

        if (!resultText || resultText.trim() === "") {
            setStatus("Nie rozpoznano mowy");
        } else {
            setStatus("Gotowe");
        }

        await refreshChatFromSession();

    } catch (err) {
        console.error(err);
        setStatus("Błąd przetwarzania");
    } finally {
        setButtons(false);
        recorder.releaseMicrophone();
    }
}

const recorder = new AudioRecorder(handleRecordingResult);

startBtn.addEventListener("click", async () => {
    if (audioSupport.mode === "unsupported") {
        setStatus("Błąd: ta przeglądarka nie obsługuje nagrywania dźwięku");
        return;
    }

    try {
        await recorder.start();
        setButtons(true);
        setStatus("Nagrywanie...", true);
    } catch (err) {
        console.error(err);
        setStatus("Błąd: Brak dostępu do mikrofonu");
        setButtons(false);
    }
});

stopBtn.addEventListener("click", async () => {
    setStatus("Zatrzymywanie...");
    await recorder.stop();
});

clearBtn.addEventListener("click", () => {
    output.value = "";
    updateCount();
    setStatus("Wyczyszczono podgląd sesji");
});

copyBtn.addEventListener("click", () => {
    if (output.value) {
        navigator.clipboard.writeText(output.value);
        setStatus("Skopiowano do schowka");
    }
});

output.addEventListener("input", updateCount);

// Ładuje listę języków z serwera i uzupełnia selektor.
async function loadLanguages() {
    try {
        populateLanguageSelect(await fetchSupportedLanguages());
    } catch (error) {
        console.error('Nie udało się załadować języków:', error);
    }
}

async function init() {
    startBtn.disabled = true;
    setStatus("Inicjalizacja sesji...");

    loadLanguages();
    await startNewSession();

    if (getSessionId()) {
        startBtn.disabled = false;
        setStatus("System gotowy");
    } else {
        setStatus("Błąd sesji - odśwież stronę");
    }

    showAudioFormat(describeAudioSupport(audioSupport));
    updateCount();
}

if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
