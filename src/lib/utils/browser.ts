export type TranscriptionSupport =
  | 'supported'      // Chromium-based (Chrome, Edge, Brave, Arc, Opera)
  | 'safari'         // Safari — transformers.js v3 memory/crash bugs
  | 'firefox'        // Firefox — WebGPU not shipped; WASM fallback unreliable for Whisper
  | 'unknown';       // Anything else — treat as unsupported until confirmed

export function getTranscriptionSupport(): TranscriptionSupport {
  if (typeof navigator === 'undefined') return 'unknown';

  const ua = navigator.userAgent;

  // Safari detection: has "Safari" but NOT "Chrome" or "Chromium"
  // (Chrome UA contains both "Safari" and "Chrome")
  const isSafari =
    /Safari\//.test(ua) && !/Chrome\//.test(ua) && !/Chromium\//.test(ua);

  if (isSafari) return 'safari';

  // Firefox
  if (/Firefox\//.test(ua)) return 'firefox';

  // Chromium-based: Chrome, Edge, Brave, Arc, Opera
  if (/Chrome\//.test(ua) || /Chromium\//.test(ua)) return 'supported';

  return 'unknown';
}

export function supportsAutoTranscription(): boolean {
  return getTranscriptionSupport() === 'supported';
}
