import { describe, it, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { transcriptStore, transcriptActions } from '../../src/lib/stores/transcript.store';
import type { OtrDocument } from '../../src/types/otr';

const SAMPLE_OTR: OtrDocument = {
  text: '<p>Hello <strong>world</strong></p>',
  media: 'interview.mp3',
  'media-source': 'blob:http://localhost/123',
  'media-time': 42.5
};

describe('transcriptStore initial state', () => {
  beforeEach(() => {
    transcriptActions.resetToEmpty();
  });

  it('starts with empty content', () => {
    expect(get(transcriptStore).content).toBe('');
  });

  it('starts as not dirty', () => {
    expect(get(transcriptStore).isDirty).toBe(false);
  });

  it('starts with no last saved time', () => {
    expect(get(transcriptStore).lastSaved).toBeNull();
  });
});

describe('setContent', () => {
  beforeEach(() => {
    transcriptActions.resetToEmpty();
  });

  it('updates content', () => {
    transcriptActions.setContent('<p>New content</p>');
    expect(get(transcriptStore).content).toBe('<p>New content</p>');
  });

  it('marks as dirty', () => {
    transcriptActions.setContent('<p>New content</p>');
    expect(get(transcriptStore).isDirty).toBe(true);
  });
});

describe('markSaved', () => {
  beforeEach(() => {
    transcriptActions.resetToEmpty();
  });

  it('clears dirty flag', () => {
    transcriptActions.setContent('<p>Something</p>');
    transcriptActions.markSaved();
    expect(get(transcriptStore).isDirty).toBe(false);
  });

  it('sets lastSaved to current time', () => {
    const before = new Date();
    transcriptActions.markSaved();
    const after = new Date();
    const savedTime = get(transcriptStore).lastSaved;
    expect(savedTime).not.toBeNull();
    expect(savedTime!.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(savedTime!.getTime()).toBeLessThanOrEqual(after.getTime());
  });
});

describe('loadFromOtr', () => {
  beforeEach(() => {
    transcriptActions.resetToEmpty();
  });

  it('loads content from OtrDocument', () => {
    transcriptActions.loadFromOtr(SAMPLE_OTR);
    expect(get(transcriptStore).content).toBe(SAMPLE_OTR.text);
  });

  it('loads media file name', () => {
    transcriptActions.loadFromOtr(SAMPLE_OTR);
    expect(get(transcriptStore).mediaFile).toBe(SAMPLE_OTR.media);
  });

  it('does not mark as dirty after loading', () => {
    transcriptActions.loadFromOtr(SAMPLE_OTR);
    expect(get(transcriptStore).isDirty).toBe(false);
  });
});

describe('setMediaFile', () => {
  beforeEach(() => {
    transcriptActions.resetToEmpty();
  });

  it('updates mediaFile and mediaSource', () => {
    transcriptActions.setMediaFile('audio.mp3', 'blob:test');
    const state = get(transcriptStore);
    expect(state.mediaFile).toBe('audio.mp3');
    expect(state.mediaSource).toBe('blob:test');
  });
});

describe('resetToEmpty', () => {
  it('clears all state', () => {
    transcriptActions.loadFromOtr(SAMPLE_OTR);
    transcriptActions.resetToEmpty();
    const state = get(transcriptStore);
    expect(state.content).toBe('');
    expect(state.mediaFile).toBe('');
    expect(state.isDirty).toBe(false);
  });
});
