<script lang="ts">
  import { getContext } from 'svelte';
  import type { Editor } from '@tiptap/core';
  import { playerStore, playerActions } from '../stores/player.store';
  import { uiActions } from '../stores/ui.store';
  import { formatTime } from '../utils/time';

  const editor = getContext<() => Editor | null>('getEditor');

  $: currentEditor = editor?.();
  $: isPlaying = $playerStore.playing;
  $: currentTime = $playerStore.currentTime;
  $: playbackRate = $playerStore.playbackRate;
  $: hasMedia = $playerStore.file !== null;
</script>

<div class="toolbar" role="toolbar" aria-label="Playback controls">
  <!-- Play/Pause -->
  <button
    class="toolbar__btn toolbar__btn--primary"
    on:click={playerActions.togglePlayPause}
    disabled={!hasMedia}
    aria-label={isPlaying ? 'Pause' : 'Play'}
    title={isPlaying ? 'Pause (Esc)' : 'Play (Esc)'}
  >
    {#if isPlaying}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="6" y="4" width="4" height="16" />
        <rect x="14" y="4" width="4" height="16" />
      </svg>
    {:else}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <polygon points="5,3 19,12 5,21" />
      </svg>
    {/if}
  </button>

  <!-- Rewind -->
  <button
    class="toolbar__btn"
    on:click={playerActions.rewind}
    disabled={!hasMedia}
    aria-label="Rewind 1.5 seconds"
    title="Rewind (F1 / Ctrl+1)"
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 .49-3.82" />
    </svg>
  </button>

  <!-- Fast Forward -->
  <button
    class="toolbar__btn"
    on:click={playerActions.fastForward}
    disabled={!hasMedia}
    aria-label="Fast forward 1.5 seconds"
    title="Fast forward (F2 / Ctrl+2)"
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-.49-3.82" />
    </svg>
  </button>

  <!-- Time display -->
  <span class="toolbar__time" aria-live="polite" aria-label="Current time">
    {formatTime(currentTime)}
  </span>

  <!-- Playback speed -->
  <div class="toolbar__speed">
    <button
      class="toolbar__btn toolbar__btn--sm"
      on:click={playerActions.speedDown}
      disabled={!hasMedia}
      aria-label="Decrease playback speed"
      title="Speed down (F3 / Ctrl+3)"
    >−</button>
    <span
      class="toolbar__speed-value"
      aria-label={`Playback speed: ${playbackRate}x`}
    >
      {playbackRate.toFixed(2)}×
    </span>
    <button
      class="toolbar__btn toolbar__btn--sm"
      on:click={playerActions.speedUp}
      disabled={!hasMedia}
      aria-label="Increase playback speed"
      title="Speed up (F4 / Ctrl+4)"
    >+</button>
  </div>

  <div class="toolbar__divider" aria-hidden="true"></div>

  <!-- Text formatting -->
  <button
    class="toolbar__btn toolbar__btn--format"
    class:toolbar__btn--active={currentEditor?.isActive('bold')}
    on:click={() => currentEditor?.chain().focus().toggleBold().run()}
    disabled={!currentEditor}
    aria-label="Bold"
    title="Bold (Ctrl+B)"
  >
    <strong>B</strong>
  </button>

  <button
    class="toolbar__btn toolbar__btn--format"
    class:toolbar__btn--active={currentEditor?.isActive('italic')}
    on:click={() => currentEditor?.chain().focus().toggleItalic().run()}
    disabled={!currentEditor}
    aria-label="Italic"
    title="Italic (Ctrl+I)"
  >
    <em>I</em>
  </button>

  <button
    class="toolbar__btn toolbar__btn--format"
    class:toolbar__btn--active={currentEditor?.isActive('underline')}
    on:click={() => currentEditor?.chain().focus().toggleUnderline().run()}
    disabled={!currentEditor}
    aria-label="Underline"
    title="Underline (Ctrl+U)"
  >
    <u>U</u>
  </button>

  <div class="toolbar__divider" aria-hidden="true"></div>

  <!-- Insert timestamp -->
  <button
    class="toolbar__btn"
    on:click={() => {
      currentEditor?.commands.insertTimestamp($playerStore.currentTime);
    }}
    disabled={!currentEditor || !hasMedia}
    aria-label="Insert timestamp"
    title="Insert timestamp (Ctrl+J)"
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  </button>

  <!-- Go to time -->
  <button
    class="toolbar__btn"
    on:click={uiActions.openTimePicker}
    disabled={!hasMedia}
    aria-label="Go to time"
    title="Go to time (Ctrl+K)"
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  </button>
</div>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-4);
    background: var(--color-paper-raised);
    border-bottom: 1px solid var(--color-border);
    flex-wrap: wrap;
  }

  .toolbar__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--color-ink);
    cursor: pointer;
    font-family: var(--font-ui);
    font-size: 0.875rem;
    transition: background-color 0.1s, color 0.1s;
  }

  .toolbar__btn:hover:not(:disabled) {
    background: color-mix(in srgb, var(--color-ink) 8%, transparent);
  }

  .toolbar__btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .toolbar__btn--primary {
    background: var(--color-accent);
    color: white;
    border-color: var(--color-accent);
  }

  .toolbar__btn--primary:hover:not(:disabled) {
    background: var(--color-accent-hover);
  }

  .toolbar__btn--active {
    background: color-mix(in srgb, var(--color-accent) 15%, transparent);
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .toolbar__btn--sm {
    width: 24px;
    height: 24px;
    font-size: 1.1rem;
    font-weight: bold;
  }

  .toolbar__btn--format {
    font-family: serif;
    font-size: 1rem;
  }

  .toolbar__time {
    font-family: var(--font-mono);
    font-size: 0.875rem;
    color: var(--color-ink);
    min-width: 48px;
    text-align: center;
    padding: 0 var(--space-2);
  }

  .toolbar__speed {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }

  .toolbar__speed-value {
    font-family: var(--font-mono);
    font-size: 0.8rem;
    min-width: 42px;
    text-align: center;
    color: var(--color-ink-muted);
  }

  .toolbar__divider {
    width: 1px;
    height: 24px;
    background: var(--color-border);
    margin: 0 var(--space-1);
  }
</style>
