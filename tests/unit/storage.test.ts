import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  saveToStorage,
  loadFromStorage,
  STORAGE_KEY_CURRENT,
  BACKUP_PREFIX,
  MAX_BACKUPS
} from '../../src/lib/storage/storage.utils';
import type { OtrDocument } from '../../src/types/otr';

const SAMPLE_DOC: OtrDocument = {
  text: '<p>Test transcript</p>',
  media: 'test.mp3',
  'media-source': '',
  'media-time': 10.5
};

describe('saveToStorage / loadFromStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves and loads a document', () => {
    saveToStorage(STORAGE_KEY_CURRENT, SAMPLE_DOC);
    const loaded = loadFromStorage(STORAGE_KEY_CURRENT);
    expect(loaded).toEqual(SAMPLE_DOC);
  });

  it('returns null when key does not exist', () => {
    expect(loadFromStorage('nonexistent')).toBeNull();
  });

  it('overwrites existing data', () => {
    saveToStorage(STORAGE_KEY_CURRENT, SAMPLE_DOC);
    const updated = { ...SAMPLE_DOC, text: '<p>Updated</p>' };
    saveToStorage(STORAGE_KEY_CURRENT, updated);
    expect(loadFromStorage(STORAGE_KEY_CURRENT)).toEqual(updated);
  });
});

describe('backup key format', () => {
  it('backup prefix is correct', () => {
    expect(BACKUP_PREFIX).toBe('otr-backup-');
  });

  it('backup key includes ISO timestamp', () => {
    const now = new Date('2024-01-15T10:30:00.000Z');
    const key = `${BACKUP_PREFIX}${now.toISOString()}`;
    expect(key).toBe('otr-backup-2024-01-15T10:30:00.000Z');
  });
});

describe('MAX_BACKUPS constant', () => {
  it('is 100', () => {
    expect(MAX_BACKUPS).toBe(100);
  });
});

describe('STORAGE_KEY_CURRENT', () => {
  it('is otr-current', () => {
    expect(STORAGE_KEY_CURRENT).toBe('otr-current');
  });
});
