export interface TranscriptionSegment {
  text: string;
  startTime: number; // seconds
  endTime: number;   // seconds
}

export type TranscriptionStatus =
  | 'idle'
  | 'loading-model'
  | 'transcribing'
  | 'complete'
  | 'error'
  | 'cancelled';

export type WorkerInboundMessage =
  | { type: 'LOAD_MODEL'; payload: { modelId: string } }
  | { type: 'START_TRANSCRIPTION'; payload: { audioBuffer: ArrayBuffer; language: string | null } }
  | { type: 'CANCEL' };

export type WorkerOutboundMessage =
  | { type: 'MODEL_LOADING'; payload: { progress: number; file: string } }
  | { type: 'MODEL_READY'; payload: { backend: 'webgpu' | 'wasm' } }
  | { type: 'TRANSCRIPTION_PROGRESS'; payload: { progress: number; chunk: string; startTime: number } }
  | { type: 'TRANSCRIPTION_COMPLETE'; payload: { segments: TranscriptionSegment[] } }
  | { type: 'TRANSCRIPTION_ERROR'; payload: { message: string } }
  | { type: 'CANCELLED' };
