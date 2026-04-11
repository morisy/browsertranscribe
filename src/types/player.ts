export interface PlayerState {
  file: File | null;
  fileName: string;
  objectUrl: string | null;
  playing: boolean;
  currentTime: number;  // seconds
  duration: number;     // seconds
  playbackRate: number; // 0.5 to 2.0, step 0.125
  error: string | null;
}

export const PLAYBACK_RATE_MIN = 0.5;
export const PLAYBACK_RATE_MAX = 2.0;
export const PLAYBACK_RATE_STEP = 0.125;
export const SKIP_SECONDS = 1.5;
