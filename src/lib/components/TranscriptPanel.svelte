<script lang="ts">
  import { transcriptionStore, transcriptionActions } from '../stores/transcription.store';
  import { playerStore } from '../stores/player.store';
  import EditorComponent from './Editor.svelte';
  import TranscriptionProgress from './TranscriptionProgress.svelte';

  export let modelSize: 'tiny' | 'base' | 'small' = 'base';
  export let language: string | null = null;

  $: isTranscribing =
    $transcriptionStore.status === 'loading-model' ||
    $transcriptionStore.status === 'transcribing';

  function startTranscription() {
    if ($playerStore.file) {
      transcriptionActions.startTranscription($playerStore.file, modelSize, language);
    }
  }
</script>

<div class="transcript-panel">
  <TranscriptionProgress />

  {#if $playerStore.file && $transcriptionStore.status === 'idle'}
    <div class="transcript-panel__auto">
      <button
        class="auto-btn"
        on:click={startTranscription}
        disabled={isTranscribing}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
        Auto-transcribe
      </button>
      <p class="auto-btn__hint">
        Uses AI to generate a draft transcript. You can edit it afterward.
      </p>
    </div>
  {/if}

  <EditorComponent editable={!isTranscribing} />
</div>

<style>
  .transcript-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
  }

  .transcript-panel__auto {
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border);
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  .auto-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-4);
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: 4px;
    font-family: var(--font-ui);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.1s;
  }

  .auto-btn:hover:not(:disabled) {
    background: var(--color-accent-hover);
  }

  .auto-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .auto-btn__hint {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    margin: 0;
  }
</style>
