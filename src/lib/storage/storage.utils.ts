import type { OtrDocument } from '../../types/otr';

export const STORAGE_KEY_CURRENT = 'otr-current';
export const BACKUP_PREFIX = 'otr-backup-';
export const MAX_BACKUPS = 100;

export function saveToStorage(key: string, doc: OtrDocument): void {
  localStorage.setItem(key, JSON.stringify(doc));
}

export function loadFromStorage(key: string): OtrDocument | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as OtrDocument;
  } catch {
    return null;
  }
}

export function removeFromStorage(key: string): void {
  localStorage.removeItem(key);
}
