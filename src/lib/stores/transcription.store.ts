import { writable } from 'svelte/store';
import type { TranscriptionStatus, TranscriptionSegment, WorkerOutboundMessage } from '../../types/transcription';

interface TranscriptionState {
  status: TranscriptionStatus;
  progress: number;        // 0-100
  currentSegment: string;
  modelName: string;
  backend: 'webgpu' | 'wasm' | null;
  error: string | null;
  segments: TranscriptionSegment[];
}

const DEFAULT_STATE: TranscriptionState = {
  status: 'idle',
  progress: 0,
  currentSegment: '',
  modelName: '',
  backend: null,
  error: null,
  segments: []
};

export const transcriptionStore = writable<TranscriptionState>({ ...DEFAULT_STATE });

let _worker: Worker | null = null;
// Holds the decoded audio, waiting for MODEL_READY before sending to worker
let _pendingAudio: Float32Array | null = null;
let _pendingLanguage: string | null = null;

/**
 * Decode an audio File to a 16 kHz mono Float32Array using the Web Audio API.
 * Must be called on the main thread (AudioContext not available in workers in
 * Firefox/Safari).
 */
async function decodeAudioFile(file: File): Promise<Float32Array> {
  const arrayBuffer = await file.arrayBuffer();

  // Decode at the file's native rate first
  const tempCtx = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await tempCtx.decodeAudioData(arrayBuffer);
  } finally {
    await tempCtx.close();
  }

  // Resample to 16 kHz mono (required by Whisper)
  const targetRate = 16000;
  const offlineCtx = new OfflineAudioContext(
    1,
    Math.ceil(decoded.duration * targetRate),
    targetRate
  );
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);
  const resampled = await offlineCtx.startRendering();
  return resampled.getChannelData(0).slice(); // copy so we can transfer it
}

function post(msg: WorkerOutboundMessage): void {
  transcriptionActions._handleWorkerMessage(msg);
}

export const transcriptionActions = {
  async startTranscription(
    file: File,
    modelSize: 'tiny' | 'base' | 'small' = 'base',
    language: string | null = null
  ): Promise<void> {
    if (_worker) {
      _worker.terminate();
      _worker = null;
    }
    _pendingAudio = null;
    _pendingLanguage = language;

    transcriptionStore.update(() => ({
      ...DEFAULT_STATE,
      status: 'loading-model',
      modelName: `Whisper ${modelSize.charAt(0).toUpperCase() + modelSize.slice(1)}`
    }));

    // Step 1: decode audio on the main thread before spawning the worker.
    // OfflineAudioContext is not available in Web Workers in Firefox/Safari.
    let audioData: Float32Array;
    try {
      audioData = await decodeAudioFile(file);
    } catch (err) {
      transcriptionStore.update((s) => ({
        ...s,
        status: 'error',
        error: `Could not decode audio: ${String(err)}`
      }));
      return;
    }

    _pendingAudio = audioData;

    // Step 2: create worker and start model loading
    _worker = new Worker(
      new URL('../workers/transcription.worker.ts', import.meta.url),
      { type: 'module' }
    );

    _worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
      transcriptionActions._handleWorkerMessage(event.data);
    };

    _worker.onerror = (error) => {
      transcriptionStore.update((s) => ({
        ...s,
        status: 'error',
        error: error.message || 'Worker crashed'
      }));
      _worker = null;
    };

    const modelId = `onnx-community/whisper-${modelSize}`;
    _worker.postMessage({ type: 'LOAD_MODEL', payload: { modelId } });
    // START_TRANSCRIPTION is sent only after MODEL_READY — see _handleWorkerMessage
  },

  cancel(): void {
    if (_worker) {
      _worker.postMessage({ type: 'CANCEL' });
    }
    _pendingAudio = null;
  },

  reset(): void {
    if (_worker) {
      _worker.terminate();
      _worker = null;
    }
    _pendingAudio = null;
    transcriptionStore.set({ ...DEFAULT_STATE });
  },

  _handleWorkerMessage(msg: WorkerOutboundMessage): void {
    switch (msg.type) {
      case 'MODEL_LOADING':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'loading-model',
          // Model loading progress goes 0→100 on first load, then instantly ready on cache hit
          progress: Math.round(msg.payload.progress * 0.5) // reserve 0-50% for model load
        }));
        break;

      case 'MODEL_READY':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'transcribing',
          progress: 50,
          backend: msg.payload.backend
        }));
        // Step 3: model is ready — NOW send the pre-decoded audio (no race condition)
        if (_worker && _pendingAudio) {
          const audio = _pendingAudio;
          const language = _pendingLanguage;
          _pendingAudio = null;
          // Transfer the Float32Array buffer to the worker (zero-copy)
          _worker.postMessage(
            { type: 'START_TRANSCRIPTION', payload: { audioData: audio, language } },
            [audio.buffer]
          );
        }
        break;

      case 'TRANSCRIPTION_PROGRESS':
        transcriptionStore.update((s) => ({
          ...s,
          // Map transcription progress (0-100) to the 50-100% range of overall progress
          progress: 50 + Math.round(msg.payload.progress * 0.5),
          currentSegment: msg.payload.chunk
        }));
        break;

      case 'TRANSCRIPTION_COMPLETE':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'complete',
          progress: 100,
          segments: msg.payload.segments
        }));
        _worker = null;
        break;

      case 'TRANSCRIPTION_ERROR':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'error',
          error: msg.payload.message
        }));
        _worker = null;
        break;

      case 'CANCELLED':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'cancelled',
          progress: 0
        }));
        _worker = null;
        break;
    }
  }
};
