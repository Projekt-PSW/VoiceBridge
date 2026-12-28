// Nagrywanie dźwięku: wybór sposobu nagrywania zależnie od przeglądarki i obsługa mikrofonu.

import { detectAudioSupport, WavRecorder } from './audio-format.js';

export const audioSupport = detectAudioSupport();

export class AudioRecorder {
    constructor(onFinished) {
        this.onFinished = onFinished;
        this.mediaRecorder = null;
        this.wavRecorder = null;
        this.stream = null;
    }

    async start() {
        this.wavRecorder = audioSupport.mode === "wav" ? new WavRecorder() : null;

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            if (this.wavRecorder) {
                await this.wavRecorder.start(this.stream);
                return;
            }

            const chunks = [];
            const recorder = new MediaRecorder(this.stream, { mimeType: audioSupport.mimeType });

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = async () => {
                const blob = new Blob(chunks, { type: recorder.mimeType || audioSupport.mimeType });
                await this.onFinished(blob, {
                    encoding: audioSupport.encoding,
                    sampleRateHertz: audioSupport.sampleRateHertz
                });
            };

            recorder.start();
            this.mediaRecorder = recorder;
        } catch (err) {
            this.discard();
            throw err;
        }
    }

    async stop() {
        if (this.wavRecorder) {
            const recorder = this.wavRecorder;
            this.wavRecorder = null;
            const wav = await recorder.stop();
            await this.onFinished(wav.blob, { encoding: "LINEAR16", sampleRateHertz: wav.sampleRateHertz });
        } else if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
            this.mediaRecorder.stop();
        }
    }

    releaseMicrophone() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
    }
    discard() {
        if (this.wavRecorder) {
            this.wavRecorder.dispose();
            this.wavRecorder = null;
        }
        this.mediaRecorder = null;
        this.releaseMicrophone();
    }
}
