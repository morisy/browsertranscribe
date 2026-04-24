import { get } from 'svelte/store';
import { transcriptStore, transcriptActions } from '../stores/transcript.store';
import { playerStore } from '../stores/player.store';
import { saveToStorage, STORAGE_KEY_CURRENT } from './storage.utils';
import { createBackup } from './backup';
import { buildOtrDocument } from '../export/exportOtr';

const AUTOSAVE_INTERVAL_MS = 1000;
const BACKUP_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

const MIN_BACKUP_INTERVAL_MS = 2 * 60 * 1000; // don't create more than 1 backup per 2 min

let autosaveTimer: ReturnType<typeof setInterval> | null = null;
let backupTimer: ReturnType<typeof setInterval> | null = null;
let lastBackupTime = 0;

export function startAutosave(): void {
  if (autosaveTimer) return;

  autosaveTimer = setInterval(() => {
    const transcript = get(transcriptStore);
    if (!transcript.isDirty) return;

    const player = get(playerStore);
    const doc = buildOtrDocument(
      transcript.content,
      transcript.mediaFile,
      transcript.mediaSource,
      player.currentTime
    );

    saveToStorage(STORAGE_KEY_CURRENT, doc);
    transcriptActions.markSaved();
  }, AUTOSAVE_INTERVAL_MS);

  backupTimer = setInterval(() => {
    const transcript = get(transcriptStore);
    const player = get(playerStore);
    const doc = buildOtrDocument(
      transcript.content,
      transcript.mediaFile,
      transcript.mediaSource,
      player.currentTime
    );
    createBackup(doc);
    lastBackupTime = Date.now();
  }, BACKUP_INTERVAL_MS);
}

export function stopAutosave(): void {
  if (autosaveTimer) {
    clearInterval(autosaveTimer);
    autosaveTimer = null;
  }
  if (backupTimer) {
    clearInterval(backupTimer);
    backupTimer = null;
  }
}

export function manualSave(): void {
  const transcript = get(transcriptStore);
  const player = get(playerStore);
  const doc = buildOtrDocument(
    transcript.content,
    transcript.mediaFile,
    transcript.mediaSource,
    player.currentTime
  );
  saveToStorage(STORAGE_KEY_CURRENT, doc);
  if (Date.now() - lastBackupTime >= MIN_BACKUP_INTERVAL_MS) {
    createBackup(doc);
    lastBackupTime = Date.now();
  }
  transcriptActions.markSaved();
}
