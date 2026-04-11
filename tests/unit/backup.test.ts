import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  createBackup,
  listBackups,
  pruneBackups,
  MAX_BACKUPS,
  BACKUP_PREFIX
} from '../../src/lib/storage/backup';
import type { OtrDocument } from '../../src/types/otr';

const SAMPLE_DOC: OtrDocument = {
  text: '<p>Backup test</p>',
  media: 'audio.mp3',
  'media-source': '',
  'media-time': 0
};

describe('createBackup', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores a backup with a timestamped key', () => {
    const key = createBackup(SAMPLE_DOC);
    expect(key).toMatch(new RegExp(`^${BACKUP_PREFIX}`));
    const stored = localStorage.getItem(key);
    expect(stored).not.toBeNull();
  });

  it('stored backup deserializes correctly', () => {
    const key = createBackup(SAMPLE_DOC);
    const parsed = JSON.parse(localStorage.getItem(key)!);
    expect(parsed.text).toBe(SAMPLE_DOC.text);
  });

  it('creates unique keys on successive calls', async () => {
    const key1 = createBackup(SAMPLE_DOC);
    await new Promise((r) => setTimeout(r, 5));
    const key2 = createBackup(SAMPLE_DOC);
    expect(key1).not.toBe(key2);
  });
});

describe('listBackups', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns empty array when no backups', () => {
    expect(listBackups()).toHaveLength(0);
  });

  it('returns backups sorted newest-first', () => {
    // Manually insert backups with known timestamps
    const old = new Date('2024-01-01T00:00:00.000Z').toISOString();
    const recent = new Date('2024-06-01T00:00:00.000Z').toISOString();
    localStorage.setItem(`${BACKUP_PREFIX}${old}`, JSON.stringify(SAMPLE_DOC));
    localStorage.setItem(`${BACKUP_PREFIX}${recent}`, JSON.stringify(SAMPLE_DOC));

    const backups = listBackups();
    expect(backups).toHaveLength(2);
    expect(backups[0].key).toContain(recent);
    expect(backups[1].key).toContain(old);
  });

  it('only returns backup keys, not other localStorage keys', () => {
    localStorage.setItem('some-other-key', 'value');
    localStorage.setItem(`${BACKUP_PREFIX}2024-01-01T00:00:00.000Z`, JSON.stringify(SAMPLE_DOC));
    const backups = listBackups();
    expect(backups).toHaveLength(1);
  });
});

describe('pruneBackups', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('does not prune when under limit', () => {
    for (let i = 0; i < 5; i++) {
      const ts = new Date(i * 1000).toISOString();
      localStorage.setItem(`${BACKUP_PREFIX}${ts}`, JSON.stringify(SAMPLE_DOC));
    }
    pruneBackups();
    expect(listBackups()).toHaveLength(5);
  });

  it('prunes oldest backups when over MAX_BACKUPS', () => {
    // Insert MAX_BACKUPS + 5 backups
    for (let i = 0; i < MAX_BACKUPS + 5; i++) {
      const ts = new Date(i * 1000).toISOString();
      localStorage.setItem(`${BACKUP_PREFIX}${ts}`, JSON.stringify(SAMPLE_DOC));
    }
    pruneBackups();
    expect(listBackups()).toHaveLength(MAX_BACKUPS);
  });

  it('keeps the newest backups after pruning', () => {
    // The newest backup should have the largest timestamp
    for (let i = 0; i < MAX_BACKUPS + 1; i++) {
      const ts = new Date(i * 1000).toISOString();
      localStorage.setItem(`${BACKUP_PREFIX}${ts}`, JSON.stringify(SAMPLE_DOC));
    }
    pruneBackups();
    const backups = listBackups();
    // newest backup (index MAX_BACKUPS) should still exist
    const newestTs = new Date(MAX_BACKUPS * 1000).toISOString();
    expect(backups[0].key).toContain(newestTs);
  });
});
