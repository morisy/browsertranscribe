<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import { listBackups, deleteBackup, clearAllBackups } from '../storage/backup';
  import type { OtrBackup } from '../../types/otr';

  const dispatch = createEventDispatcher<{ restore: { backup: OtrBackup } }>();

  let backups: OtrBackup[] = [];

  onMount(() => {
    backups = listBackups();
  });

  export function refresh() {
    backups = listBackups();
  }

  function handleDelete(event: MouseEvent, key: string) {
    event.stopPropagation();
    deleteBackup(key);
    backups = listBackups();
  }

  function handleClearAll() {
    if (!confirm('Delete all saved transcripts? This cannot be undone.')) return;
    clearAllBackups();
    backups = [];
  }

  function formatDate(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function previewText(doc: OtrBackup['document']): string {
    if (!doc.text) return 'Empty transcript';
    const plain = doc.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return plain.length > 60 ? plain.slice(0, 60) + '…' : plain || 'Empty transcript';
  }
</script>

<div class="history">
  {#if backups.length === 0}
    <p class="history__empty">No saved transcripts yet.<br />Ctrl+S saves at any time.</p>
  {:else}
    <ul class="history__list">
      {#each backups as backup (backup.key)}
        <li class="history__row">
          <button
            class="history__item"
            on:click={() => dispatch('restore', { backup })}
            title="Restore this transcript"
          >
            <span class="history__media">{backup.document.media || 'Untitled'}</span>
            <span class="history__meta">
              <span class="history__time">{formatDate(backup.timestamp)}</span>
              <span class="history__preview">{previewText(backup.document)}</span>
            </span>
          </button>
          <button
            class="history__delete"
            on:click={(e) => handleDelete(e, backup.key)}
            aria-label="Delete this saved transcript"
            title="Delete"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"/>
            </svg>
          </button>
        </li>
      {/each}
    </ul>

    <button class="history__clear" on:click={handleClearAll}>
      Clear all
    </button>
  {/if}
</div>

<style>
  .history {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }

  .history__empty {
    padding: 16px 12px;
    font-size: 0.8125rem;
    color: var(--gray-3);
    line-height: 1.5;
    text-align: center;
  }

  .history__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
    flex: 1;
  }

  .history__row {
    display: flex;
    align-items: stretch;
    border-radius: var(--radius-sm);
    overflow: hidden;
  }

  .history__row:hover {
    background: var(--blue-1);
  }

  .history__row:hover .history__delete {
    opacity: 1;
  }

  .history__item {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 7px 6px 7px 10px;
    text-align: left;
    cursor: pointer;
    border: none;
    background: none;
    color: var(--gray-5);
  }

  .history__delete {
    flex-shrink: 0;
    width: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    color: var(--gray-3);
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.1s, color 0.1s;
    padding: 0;
  }

  .history__delete:hover {
    color: var(--red-3);
  }

  .history__media {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--gray-5);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .history__meta {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .history__time {
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    color: var(--gray-3);
    font-weight: 600;
  }

  .history__preview {
    font-size: 0.75rem;
    color: var(--gray-4);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .history__clear {
    margin: 8px 10px 4px;
    padding: 4px 8px;
    background: none;
    border: none;
    font-family: var(--font-sans);
    font-size: 0.75rem;
    color: var(--gray-3);
    cursor: pointer;
    text-align: left;
    border-radius: var(--radius-sm);
  }

  .history__clear:hover {
    background: var(--orange-1);
    color: var(--orange-4);
  }
</style>
