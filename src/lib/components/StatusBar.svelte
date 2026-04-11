<script lang="ts">
  import { transcriptStore } from '../stores/transcript.store';
  import { transcriptionStore } from '../stores/transcription.store';

  $: lastSaved = $transcriptStore.lastSaved;
  $: isDirty = $transcriptStore.isDirty;
  $: backend = $transcriptionStore.backend;

  function formatRelativeTime(date: Date | null): string {
    if (!date) return '';
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 5) return 'Just saved';
    if (seconds < 60) return `Saved ${seconds}s ago`;
    const mins = Math.floor(seconds / 60);
    return `Saved ${mins}m ago`;
  }

  let relativeTime = '';
  let timer: ReturnType<typeof setInterval>;

  $: {
    relativeTime = formatRelativeTime(lastSaved);
  }

  import { onMount, onDestroy } from 'svelte';
  onMount(() => {
    timer = setInterval(() => {
      relativeTime = formatRelativeTime(lastSaved);
    }, 5000);
  });

  onDestroy(() => clearInterval(timer));
</script>

<div class="status-bar" aria-label="Status bar">
  <span class="status-bar__save" aria-live="polite">
    {#if isDirty}
      <span class="status-bar__dot status-bar__dot--unsaved" title="Unsaved changes"></span>
      Unsaved changes
    {:else if lastSaved}
      <span class="status-bar__dot status-bar__dot--saved" title="Saved"></span>
      {relativeTime}
    {/if}
  </span>

  {#if backend}
    <span class="status-bar__backend">
      {backend === 'webgpu' ? '⚡ WebGPU' : '🖥 CPU'}
    </span>
  {/if}
</div>

<style>
  .status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-1) var(--space-4);
    background: var(--color-paper-raised);
    border-top: 1px solid var(--color-border);
    font-family: var(--font-ui);
    font-size: 0.75rem;
    color: var(--color-ink-muted);
    height: 28px;
  }

  .status-bar__save {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }

  .status-bar__dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  .status-bar__dot--saved {
    background: #27ae60;
  }

  .status-bar__dot--unsaved {
    background: #e67e22;
  }

  .status-bar__backend {
    font-family: var(--font-mono);
    font-size: 0.7rem;
  }
</style>
