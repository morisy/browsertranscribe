<script lang="ts">
  import { transcriptionStore, transcriptionActions } from '../stores/transcription.store';
  import { transcriptStore, transcriptActions } from '../stores/transcript.store';
  import { segmentsToHtml } from '../editor/editor.utils';
  import { uiActions } from '../stores/ui.store';

  $: status = $transcriptionStore.status;
  $: progress = $transcriptionStore.progress;
  $: isActive = status === 'loading-model' || status === 'transcribing';

  // When transcription completes, insert segments into editor
  $: if (status === 'complete' && $transcriptionStore.segments.length > 0) {
    const html = segmentsToHtml($transcriptionStore.segments);
    transcriptActions.setContent(html);
    uiActions.enterWorkspace();
  }
</script>

{#if isActive}
  <div class="progress" role="status" aria-live="polite" aria-label="Transcription in progress">
    <div class="progress__header">
      <span class="progress__label">
        {#if status === 'loading-model'}
          Loading {$transcriptionStore.modelName}…
        {:else}
          Transcribing…
        {/if}
      </span>
      {#if $transcriptionStore.backend}
        <span class="progress__badge" title="Processing backend">
          {$transcriptionStore.backend === 'webgpu' ? '⚡ WebGPU' : '🖥 CPU'}
        </span>
      {/if}
    </div>

    <div class="progress__bar-track" aria-hidden="true">
      <div
        class="progress__bar-fill"
        style="width: {progress}%"
      ></div>
    </div>

    {#if $transcriptionStore.currentSegment}
      <p class="progress__segment">"{$transcriptionStore.currentSegment}"</p>
    {/if}

    <button
      class="progress__cancel"
      on:click={transcriptionActions.cancel}
    >
      Cancel
    </button>
  </div>
{/if}

{#if status === 'error'}
  <div class="progress progress--error" role="alert">
    <strong>Transcription failed:</strong> {$transcriptionStore.error}
    <button class="progress__cancel" on:click={transcriptionActions.reset}>Dismiss</button>
  </div>
{/if}

<style>
  .progress {
    background: var(--color-paper-raised);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: var(--space-4);
    margin: var(--space-4);
  }

  .progress--error {
    border-color: #c0392b;
    background: color-mix(in srgb, #c0392b 5%, var(--color-paper));
    color: #c0392b;
  }

  .progress__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-3);
  }

  .progress__label {
    font-family: var(--font-ui);
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--color-ink);
  }

  .progress__badge {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    padding: 2px 8px;
    background: color-mix(in srgb, var(--color-accent) 10%, transparent);
    border-radius: 12px;
    color: var(--color-accent);
  }

  .progress__bar-track {
    height: 6px;
    background: var(--color-border);
    border-radius: 3px;
    overflow: hidden;
    margin-bottom: var(--space-3);
  }

  .progress__bar-fill {
    height: 100%;
    background: var(--color-accent);
    border-radius: 3px;
    transition: width 0.3s ease;
  }

  .progress__segment {
    font-family: var(--font-editor);
    font-size: 0.875rem;
    color: var(--color-ink-muted);
    font-style: italic;
    margin: 0 0 var(--space-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .progress__cancel {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    padding: var(--space-1) var(--space-3);
    cursor: pointer;
  }

  .progress__cancel:hover {
    color: var(--color-ink);
    border-color: var(--color-ink-muted);
  }
</style>
