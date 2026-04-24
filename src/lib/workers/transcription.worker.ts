import type { WorkerInboundMessage, WorkerOutboundMessage, TranscriptionSegment } from '../../types/transcription';

// @ts-ignore — transformers types may not be complete in worker context
import { pipeline, env } from '@huggingface/transformers';

env.allowRemoteModels = true;
env.allowLocalModels = false;

let transcriber: any = null;
let currentModelId: string | null = null;
let cancelled = false;

function post(msg: WorkerOutboundMessage): void {
  self.postMessage(msg);
}

async function loadModel(modelId: string): Promise<'webgpu' | 'wasm'> {
  if (transcriber && currentModelId === modelId) {
    return 'wasm'; // already cached
  }

  transcriber = null;
  currentModelId = null;

  // Prefer WebGPU for speed; fall back to WASM (CPU)
  const supportsWebGPU =
    typeof navigator !== 'undefined' &&
    'gpu' in navigator &&
    (await (navigator as any).gpu?.requestAdapter()) !== null;

  const device = supportsWebGPU ? 'webgpu' : 'wasm';

  transcriber = await pipeline(
    'automatic-speech-recognition',
    modelId,
    {
      device,
      // q8 quantization: ~4× smaller download, minimal accuracy loss on WASM
      // fp32 for WebGPU (quantization hurts GPU throughput less than it helps download size)
      dtype: device === 'webgpu' ? 'fp32' : 'q8',
      progress_callback: (p: { status: string; name?: string; progress?: number }) => {
        if (p.status === 'progress' && p.progress !== undefined) {
          post({
            type: 'MODEL_LOADING',
            payload: { progress: Math.round(p.progress), file: p.name ?? '' }
          });
        }
      }
    }
  );

  currentModelId = modelId;
  return device as 'webgpu' | 'wasm';
}

/**
 * Run inference on a pre-decoded 16 kHz mono Float32Array.
 * Audio decoding happens in the main thread (OfflineAudioContext is not available
 * in Web Workers on Firefox/Safari); this function only does ML inference.
 */
async function transcribeAudio(
  audioData: Float32Array,
  language: string | null
): Promise<void> {
  if (!transcriber) throw new Error('Model not loaded');

  cancelled = false;

  // whisper expects ~30-second chunks; transformers.js handles chunking internally
  // when chunk_length_s is set. We pass the full Float32Array and let it chunk.
  const result = await transcriber(audioData, {
    language: language ?? undefined,
    task: 'transcribe',
    return_timestamps: true,
    chunk_length_s: 30,
    stride_length_s: 5,
    // Stream partial results back as they are decoded
    callback_function: (partialResult: any) => {
      if (cancelled) return;
      const chunks = partialResult?.chunks ?? [];
      const lastChunk = chunks[chunks.length - 1];
      if (lastChunk) {
        const totalChunks = Math.max(chunks.length, 1);
        post({
          type: 'TRANSCRIPTION_PROGRESS',
          payload: {
            progress: Math.min(99, Math.round((chunks.length / totalChunks) * 100)),
            chunk: lastChunk.text ?? '',
            startTime: lastChunk.timestamp?.[0] ?? 0
          }
        });
      }
    }
  });

  if (cancelled) {
    post({ type: 'CANCELLED' });
    return;
  }

  // Normalise result into TranscriptionSegment[]
  const segments: TranscriptionSegment[] = [];

  if (result.chunks && Array.isArray(result.chunks)) {
    for (const c of result.chunks) {
      if (c.text?.trim()) {
        segments.push({
          text: c.text.trim(),
          startTime: c.timestamp?.[0] ?? 0,
          endTime: c.timestamp?.[1] ?? 0
        });
      }
    }
  } else if (result.text) {
    segments.push({ text: result.text.trim(), startTime: 0, endTime: 0 });
  }

  post({ type: 'TRANSCRIPTION_COMPLETE', payload: { segments } });
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;

  switch (msg.type) {
    case 'LOAD_MODEL': {
      try {
        const backend = await loadModel(msg.payload.modelId);
        post({ type: 'MODEL_READY', payload: { backend } });
      } catch (err) {
        post({ type: 'TRANSCRIPTION_ERROR', payload: { message: String(err) } });
      }
      break;
    }

    case 'START_TRANSCRIPTION': {
      try {
        // audioData is a pre-decoded Float32Array (16 kHz mono) from the main thread
        await transcribeAudio(msg.payload.audioData, msg.payload.language);
      } catch (err) {
        post({ type: 'TRANSCRIPTION_ERROR', payload: { message: String(err) } });
      }
      break;
    }

    case 'CANCEL': {
      cancelled = true;
      break;
    }
  }
};
