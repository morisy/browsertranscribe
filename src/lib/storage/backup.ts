import type { OtrBackup, OtrDocument } from '../../types/otr';
import { BACKUP_PREFIX, MAX_BACKUPS, saveToStorage, loadFromStorage } from './storage.utils';

export { MAX_BACKUPS, BACKUP_PREFIX };

/**
 * Create a new backup with the current timestamp as the key.
 * Returns the key used.
 */
export function createBackup(doc: OtrDocument): string {
  const key = `${BACKUP_PREFIX}${new Date().toISOString()}`;
  saveToStorage(key, doc);
  pruneBackups();
  return key;
}

/**
 * List all backups from localStorage, sorted newest-first.
 */
export function listBackups(): OtrBackup[] {
  const backups: OtrBackup[] = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(BACKUP_PREFIX)) continue;

    const doc = loadFromStorage(key);
    if (!doc) continue;

    const isoStr = key.slice(BACKUP_PREFIX.length);
    backups.push({
      key,
      timestamp: new Date(isoStr),
      document: doc
    });
  }

  // Sort newest-first
  backups.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  return backups;
}

/**
 * Delete a single backup by key.
 */
export function deleteBackup(key: string): void {
  localStorage.removeItem(key);
}

/**
 * Delete all backups.
 */
export function clearAllBackups(): void {
  const backups = listBackups();
  for (const backup of backups) {
    localStorage.removeItem(backup.key);
  }
}

/**
 * Remove oldest backups if count exceeds MAX_BACKUPS.
 */
export function pruneBackups(): void {
  const backups = listBackups(); // already sorted newest-first
  if (backups.length <= MAX_BACKUPS) return;

  const toRemove = backups.slice(MAX_BACKUPS);
  for (const backup of toRemove) {
    localStorage.removeItem(backup.key);
  }
}
