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

export const transcriptionActions = {
  startTranscription(
    file: File,
    modelSize: 'tiny' | 'base' | 'small' = 'base',
    language: string | null = null
  ): void {
    if (_worker) {
      _worker.terminate();
    }

    transcriptionStore.update((s) => ({
      ...DEFAULT_STATE,
      status: 'loading-model',
      modelName: `Whisper ${modelSize.charAt(0).toUpperCase() + modelSize.slice(1)}`
    }));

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
        error: error.message || 'Worker error'
      }));
    };

    const modelId = `onnx-community/whisper-${modelSize}`;
    _worker.postMessage({ type: 'LOAD_MODEL', payload: { modelId } });

    // Read file as ArrayBuffer and start transcription after model loads
    const reader = new FileReader();
    reader.onload = () => {
      if (_worker && reader.result instanceof ArrayBuffer) {
        _worker.postMessage(
          { type: 'START_TRANSCRIPTION', payload: { audioBuffer: reader.result, language } },
          [reader.result]
        );
      }
    };
    reader.readAsArrayBuffer(file);
  },

  cancel(): void {
    if (_worker) {
      _worker.postMessage({ type: 'CANCEL' });
    }
  },

  reset(): void {
    if (_worker) {
      _worker.terminate();
      _worker = null;
    }
    transcriptionStore.set({ ...DEFAULT_STATE });
  },

  _handleWorkerMessage(msg: WorkerOutboundMessage): void {
    switch (msg.type) {
      case 'MODEL_LOADING':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'loading-model',
          progress: msg.payload.progress
        }));
        break;

      case 'MODEL_READY':
        transcriptionStore.update((s) => ({
          ...s,
          status: 'transcribing',
          progress: 0,
          backend: msg.payload.backend
        }));
        break;

      case 'TRANSCRIPTION_PROGRESS':
        transcriptionStore.update((s) => ({
          ...s,
          progress: msg.payload.progress,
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
