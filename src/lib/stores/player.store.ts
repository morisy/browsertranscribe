import { writable } from 'svelte/store';
import type { PlayerState } from '../../types/player';
import {
  PLAYBACK_RATE_MIN,
  PLAYBACK_RATE_MAX,
  PLAYBACK_RATE_STEP,
  SKIP_SECONDS
} from '../../types/player';

const DEFAULT_STATE: PlayerState = {
  file: null,
  fileName: '',
  objectUrl: null,
  playing: false,
  currentTime: 0,
  duration: 0,
  playbackRate: 1.0,
  error: null
};

export const playerStore = writable<PlayerState>({ ...DEFAULT_STATE });

// Reference to the audio/video element — set by AudioPlayer component
let _mediaElement: HTMLMediaElement | null = null;

export const playerActions = {
  setMediaElement(el: HTMLMediaElement | null): void {
    _mediaElement = el;
  },

  loadFile(file: File): void {
    // Revoke old object URL if exists
    playerStore.update((state) => {
      if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
      const objectUrl = URL.createObjectURL(file);
      return {
        ...DEFAULT_STATE,
        file,
        fileName: file.name,
        objectUrl
      };
    });
  },

  play(): void {
    _mediaElement?.play();
    playerStore.update((s) => ({ ...s, playing: true }));
  },

  pause(): void {
    _mediaElement?.pause();
    playerStore.update((s) => ({ ...s, playing: false }));
  },

  togglePlayPause(): void {
    if (_mediaElement) {
      if (_mediaElement.paused) {
        _mediaElement.play();
        playerStore.update((s) => ({ ...s, playing: true }));
      } else {
        _mediaElement.pause();
        playerStore.update((s) => ({ ...s, playing: false }));
      }
    }
  },

  seek(time: number): void {
    playerStore.update((state) => {
      const clamped = Math.max(0, Math.min(time, state.duration));
      if (_mediaElement) _mediaElement.currentTime = clamped;
      return { ...state, currentTime: clamped };
    });
  },

  rewind(seconds: number = SKIP_SECONDS): void {
    playerStore.update((state) => {
      const newTime = Math.max(0, state.currentTime - seconds);
      if (_mediaElement) _mediaElement.currentTime = newTime;
      return { ...state, currentTime: newTime };
    });
  },

  fastForward(seconds: number = SKIP_SECONDS): void {
    playerStore.update((state) => {
      const newTime = Math.min(state.duration, state.currentTime + seconds);
      if (_mediaElement) _mediaElement.currentTime = newTime;
      return { ...state, currentTime: newTime };
    });
  },

  returnToStart(): void {
    if (_mediaElement) _mediaElement.currentTime = 0;
    playerStore.update((s) => ({ ...s, currentTime: 0 }));
  },

  setPlaybackRate(rate: number): void {
    const clamped = Math.max(
      PLAYBACK_RATE_MIN,
      Math.min(PLAYBACK_RATE_MAX, rate)
    );
    if (_mediaElement) _mediaElement.playbackRate = clamped;
    playerStore.update((s) => ({ ...s, playbackRate: clamped }));
  },

  speedUp(): void {
    playerStore.update((state) => {
      const newRate = Math.min(
        PLAYBACK_RATE_MAX,
        Math.round((state.playbackRate + PLAYBACK_RATE_STEP) * 1000) / 1000
      );
      if (_mediaElement) _mediaElement.playbackRate = newRate;
      return { ...state, playbackRate: newRate };
    });
  },

  speedDown(): void {
    playerStore.update((state) => {
      const newRate = Math.max(
        PLAYBACK_RATE_MIN,
        Math.round((state.playbackRate - PLAYBACK_RATE_STEP) * 1000) / 1000
      );
      if (_mediaElement) _mediaElement.playbackRate = newRate;
      return { ...state, playbackRate: newRate };
    });
  },

  syncFromElement(el: HTMLMediaElement): void {
    playerStore.update((s) => ({
      ...s,
      currentTime: el.currentTime,
      duration: el.duration || s.duration,
      playing: !el.paused
    }));
  },

  reportError(message: string): void {
    playerStore.update((s) => ({ ...s, error: message, playing: false }));
  },

  unload(): void {
    playerStore.update((state) => {
      if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
      return { ...DEFAULT_STATE };
    });
    _mediaElement = null;
  },

  // Test helpers — not for production use in components
  _setCurrentTime(time: number): void {
    playerStore.update((s) => ({ ...s, currentTime: time }));
  },

  _setDuration(duration: number): void {
    playerStore.update((s) => ({ ...s, duration }));
  }
};
