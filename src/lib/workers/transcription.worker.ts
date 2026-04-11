import type { WorkerInboundMessage, WorkerOutboundMessage, TranscriptionSegment } from '../../types/transcription';

// @ts-ignore — transformers.js does not always have perfect TS types in worker context
import { pipeline, env } from '@huggingface/transformers';

// Allow model files to be fetched from remote (HuggingFace Hub)
env.allowRemoteModels = true;
env.allowLocalModels = false;

// Model singleton
let transcriber: any = null;
let currentModelId: string | null = null;
let cancelled = false;

function post(msg: WorkerOutboundMessage): void {
  self.postMessage(msg);
}

async function loadModel(modelId: string): Promise<'webgpu' | 'wasm'> {
  if (transcriber && currentModelId === modelId) {
    return 'wasm'; // already loaded, skip
  }

  transcriber = null;
  currentModelId = null;

  // Detect WebGPU support
  const supportsWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;
  const device = supportsWebGPU ? 'webgpu' : 'wasm';

  transcriber = await pipeline(
    'automatic-speech-recognition',
    modelId,
    {
      device,
      dtype: device === 'webgpu' ? 'fp32' : 'q8',
      progress_callback: (progress: { status: string; name?: string; progress?: number }) => {
        if (progress.status === 'progress' && progress.progress !== undefined) {
          post({
            type: 'MODEL_LOADING',
            payload: {
              progress: Math.round(progress.progress),
              file: progress.name ?? ''
            }
          });
        }
      }
    }
  );

  currentModelId = modelId;
  return device as 'webgpu' | 'wasm';
}

async function transcribeBuffer(
  audioBuffer: ArrayBuffer,
  language: string | null
): Promise<void> {
  if (!transcriber) throw new Error('Model not loaded');

  cancelled = false;

  // Convert ArrayBuffer to Float32Array for processing
  // We decode the audio using OfflineAudioContext
  const audioContext = new OfflineAudioContext(1, 1, 16000);
  let audioData: Float32Array;

  try {
    const decoded = await audioContext.decodeAudioData(audioBuffer);
    // Resample to mono 16kHz as expected by Whisper
    const offlineCtx = new OfflineAudioContext(
      1,
      Math.ceil(decoded.duration * 16000),
      16000
    );
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start();
    const resampled = await offlineCtx.startRendering();
    audioData = resampled.getChannelData(0);
  } catch {
    // Fallback: pass buffer directly and let transformers.js handle it
    audioData = new Float32Array(audioBuffer);
  }

  const totalSamples = audioData.length;
  const chunkSamples = 30 * 16000; // 30 seconds chunks
  const segments: TranscriptionSegment[] = [];
  let processedSamples = 0;

  // Process in chunks to enable progress reporting
  let chunkStart = 0;
  while (chunkStart < totalSamples && !cancelled) {
    const chunkEnd = Math.min(chunkStart + chunkSamples, totalSamples);
    const chunk = audioData.slice(chunkStart, chunkEnd);
    const chunkStartTime = chunkStart / 16000;

    const result = await transcriber(chunk, {
      language: language ?? undefined,
      task: 'transcribe',
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5
    });

    if (cancelled) break;

    // Accumulate segments
    if (result.chunks && Array.isArray(result.chunks)) {
      for (const c of result.chunks) {
        segments.push({
          text: c.text,
          startTime: (c.timestamp?.[0] ?? 0) + chunkStartTime,
          endTime: (c.timestamp?.[1] ?? 0) + chunkStartTime
        });
      }
    } else if (result.text) {
      segments.push({
        text: result.text,
        startTime: chunkStartTime,
        endTime: chunkEnd / 16000
      });
    }

    processedSamples = chunkEnd;
    chunkStart = chunkEnd - (5 * 16000); // stride back by 5s to avoid cuts
    if (chunkStart < 0) chunkStart = 0;
    // Prevent infinite loop on very short audio
    if (chunkEnd >= totalSamples) break;

    const progress = Math.round((processedSamples / totalSamples) * 100);
    const lastSegment = segments[segments.length - 1];
    post({
      type: 'TRANSCRIPTION_PROGRESS',
      payload: {
        progress,
        chunk: lastSegment?.text ?? '',
        startTime: chunkStartTime
      }
    });
  }

  if (cancelled) {
    post({ type: 'CANCELLED' });
    return;
  }

  post({
    type: 'TRANSCRIPTION_COMPLETE',
    payload: { segments }
  });
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;

  switch (msg.type) {
    case 'LOAD_MODEL': {
      try {
        const backend = await loadModel(msg.payload.modelId);
        post({ type: 'MODEL_READY', payload: { backend } });
      } catch (error) {
        post({
          type: 'TRANSCRIPTION_ERROR',
          payload: { message: String(error) }
        });
      }
      break;
    }

    case 'START_TRANSCRIPTION': {
      try {
        await transcribeBuffer(msg.payload.audioBuffer, msg.payload.language);
      } catch (error) {
        post({
          type: 'TRANSCRIPTION_ERROR',
          payload: { message: String(error) }
        });
      }
      break;
    }

    case 'CANCEL': {
      cancelled = true;
      break;
    }
  }
};
