import { writable } from 'svelte/store';
import type { OtrDocument } from '../../types/otr';

interface TranscriptState {
  content: string;      // HTML content
  mediaFile: string;
  mediaSource: string;
  mediaTime: number;
  isDirty: boolean;
  lastSaved: Date | null;
}

const DEFAULT_STATE: TranscriptState = {
  content: '',
  mediaFile: '',
  mediaSource: '',
  mediaTime: 0,
  isDirty: false,
  lastSaved: null
};

export const transcriptStore = writable<TranscriptState>({ ...DEFAULT_STATE });

export const transcriptActions = {
  setContent(html: string): void {
    transcriptStore.update((s) => ({ ...s, content: html, isDirty: true }));
  },

  setMediaFile(name: string, url: string): void {
    transcriptStore.update((s) => ({
      ...s,
      mediaFile: name,
      mediaSource: url
    }));
  },

  markSaved(): void {
    transcriptStore.update((s) => ({
      ...s,
      isDirty: false,
      lastSaved: new Date()
    }));
  },

  resetToEmpty(): void {
    transcriptStore.set({ ...DEFAULT_STATE });
  },

  loadFromOtr(doc: OtrDocument): void {
    transcriptStore.set({
      content: doc.text,
      mediaFile: doc.media,
      mediaSource: doc['media-source'],
      mediaTime: doc['media-time'],
      isDirty: false,
      lastSaved: null
    });
  }
};
