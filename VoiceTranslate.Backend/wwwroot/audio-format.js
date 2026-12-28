const MEDIA_RECORDER_FORMATS = [
    { mimeType: 'audio/webm;codecs=opus', encoding: 'WEBM_OPUS', sampleRateHertz: 48000 },
    { mimeType: 'audio/ogg;codecs=opus', encoding: 'OGG_OPUS', sampleRateHertz: 48000 }
];

const WAV_TARGET_SAMPLE_RATE = 16000;

export function detectAudioSupport() {
    if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
        for (const format of MEDIA_RECORDER_FORMATS) {
            if (MediaRecorder.isTypeSupported(format.mimeType)) {
                return { mode: 'media-recorder', ...format };
            }
        }
    }

    if (window.AudioContext || window.webkitAudioContext) {
        return { mode: 'wav', encoding: 'LINEAR16' };
    }

    return { mode: 'unsupported' };
}

export function describeAudioSupport(support) {
    if (support.mode === 'media-recorder') return `${support.encoding} (${support.mimeType})`;
    if (support.mode === 'wav') return 'LINEAR16 (własny rejestrator WAV)';
    return 'brak obsługi nagrywania';
}

export function mergeBuffers(chunks) {
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Float32Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }
    return result;
}

export function downsampleBuffer(buffer, inputRate, outputRate) {
    if (outputRate >= inputRate) {
        return { samples: buffer, sampleRate: inputRate };
    }

    const ratio = inputRate / outputRate;
    const newLength = Math.floor(buffer.length / ratio);
    const result = new Float32Array(newLength);

    let offsetResult = 0;
    let offsetBuffer = 0;
    while (offsetResult < newLength) {
        const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
        let accum = 0;
        let count = 0;
        for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
            accum += buffer[i];
            count++;
        }
        result[offsetResult] = count > 0 ? accum / count : 0;
        offsetResult++;
        offsetBuffer = nextOffsetBuffer;
    }

    return { samples: result, sampleRate: outputRate };
}

export function encodeWav(samples, sampleRate) {
    const bytesPerSample = 2;
    const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
    const view = new DataView(buffer);

    const writeString = (offset, text) => {
        for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * bytesPerSample, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);              // rozmiar bloku fmt
    view.setUint16(20, 1, true);               // format PCM
    view.setUint16(22, 1, true);               // mono
    view.setUint32(24, sampleRate, true);      // częstotliwość próbkowania
    view.setUint32(28, sampleRate * bytesPerSample, true); // bajtów na sekundę
    view.setUint16(32, bytesPerSample, true);  // wyrównanie bloku
    view.setUint16(34, 16, true);              // bitów na próbkę
    writeString(36, 'data');
    view.setUint32(40, samples.length * bytesPerSample, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += bytesPerSample) {
        const clamped = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF, true);
    }

    return new Blob([view], { type: 'audio/wav' });
}

// Zapasowy rejestrator: zbiera surowe próbki z mikrofonu i po zatrzymaniu zwraca plik WAV.
export class WavRecorder {
    constructor() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.context = new AudioContextClass();
        this.chunks = [];
        this.source = null;
        this.processor = null;
    }
    async start(stream) {
        if (this.context.state === 'suspended') {
            await this.context.resume();
        }

        this.source = this.context.createMediaStreamSource(stream);
        this.processor = this.context.createScriptProcessor(4096, 1, 1);
        this.processor.onaudioprocess = (event) => {
            this.chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)));
        };

        this.source.connect(this.processor);
        this.processor.connect(this.context.destination);
    }
    async stop() {
        const inputRate = this.context.sampleRate;
        this.dispose();

        const merged = mergeBuffers(this.chunks);
        const { samples, sampleRate } = downsampleBuffer(merged, inputRate, WAV_TARGET_SAMPLE_RATE);
        return { blob: encodeWav(samples, sampleRate), sampleRateHertz: sampleRate };
    }
    dispose() {
        if (this.processor) {
            this.processor.disconnect();
            this.processor.onaudioprocess = null;
            this.processor = null;
        }
        if (this.source) {
            this.source.disconnect();
            this.source = null;
        }
        if (this.context && this.context.state !== 'closed') {
            this.context.close();
        }
    }
}
