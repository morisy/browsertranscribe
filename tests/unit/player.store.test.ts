import { describe, it, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { playerStore, playerActions } from '../../src/lib/stores/player.store';
import {
  PLAYBACK_RATE_MIN,
  PLAYBACK_RATE_MAX,
  PLAYBACK_RATE_STEP,
  SKIP_SECONDS
} from '../../src/types/player';

describe('playerStore initial state', () => {
  beforeEach(() => {
    playerActions.unload();
  });

  it('starts with no file loaded', () => {
    expect(get(playerStore).file).toBeNull();
  });

  it('starts paused', () => {
    expect(get(playerStore).playing).toBe(false);
  });

  it('starts at time 0', () => {
    expect(get(playerStore).currentTime).toBe(0);
  });

  it('starts at 1x playback rate', () => {
    expect(get(playerStore).playbackRate).toBe(1.0);
  });
});

describe('playback rate controls', () => {
  beforeEach(() => {
    playerActions.unload();
  });

  it('speedUp increases rate by PLAYBACK_RATE_STEP', () => {
    playerActions.speedUp();
    expect(get(playerStore).playbackRate).toBeCloseTo(1.0 + PLAYBACK_RATE_STEP);
  });

  it('speedDown decreases rate by PLAYBACK_RATE_STEP', () => {
    playerActions.speedDown();
    expect(get(playerStore).playbackRate).toBeCloseTo(1.0 - PLAYBACK_RATE_STEP);
  });

  it('speedUp clamps at PLAYBACK_RATE_MAX', () => {
    playerActions.setPlaybackRate(PLAYBACK_RATE_MAX);
    playerActions.speedUp();
    expect(get(playerStore).playbackRate).toBe(PLAYBACK_RATE_MAX);
  });

  it('speedDown clamps at PLAYBACK_RATE_MIN', () => {
    playerActions.setPlaybackRate(PLAYBACK_RATE_MIN);
    playerActions.speedDown();
    expect(get(playerStore).playbackRate).toBe(PLAYBACK_RATE_MIN);
  });

  it('setPlaybackRate clamps above max', () => {
    playerActions.setPlaybackRate(5.0);
    expect(get(playerStore).playbackRate).toBe(PLAYBACK_RATE_MAX);
  });

  it('setPlaybackRate clamps below min', () => {
    playerActions.setPlaybackRate(0.1);
    expect(get(playerStore).playbackRate).toBe(PLAYBACK_RATE_MIN);
  });
});

describe('seek controls', () => {
  beforeEach(() => {
    playerActions.unload();
    // Simulate a loaded file with known duration
    playerActions._setDuration(120);
  });

  it('rewind from 10s goes to 8.5s', () => {
    playerActions._setCurrentTime(10);
    playerActions.rewind();
    expect(get(playerStore).currentTime).toBeCloseTo(10 - SKIP_SECONDS);
  });

  it('rewind clamps to 0', () => {
    playerActions._setCurrentTime(1);
    playerActions.rewind();
    expect(get(playerStore).currentTime).toBe(0);
  });

  it('fastForward from 10s goes to 11.5s', () => {
    playerActions._setCurrentTime(10);
    playerActions.fastForward();
    expect(get(playerStore).currentTime).toBeCloseTo(10 + SKIP_SECONDS);
  });

  it('fastForward clamps to duration', () => {
    playerActions._setCurrentTime(119);
    playerActions.fastForward();
    expect(get(playerStore).currentTime).toBe(120);
  });

  it('returnToStart sets time to 0', () => {
    playerActions._setCurrentTime(60);
    playerActions.returnToStart();
    expect(get(playerStore).currentTime).toBe(0);
  });
});

describe('unload', () => {
  it('resets state to defaults', () => {
    playerActions._setCurrentTime(60);
    playerActions.speedUp();
    playerActions.unload();
    const state = get(playerStore);
    expect(state.file).toBeNull();
    expect(state.currentTime).toBe(0);
    expect(state.playbackRate).toBe(1.0);
    expect(state.playing).toBe(false);
  });
});
