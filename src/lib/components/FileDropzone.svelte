<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { isAcceptedMediaType, getAcceptAttribute } from '../utils/media';

  const dispatch = createEventDispatcher<{ 'file-selected': { file: File } }>();

  export let disabled = false;

  let dragOver = false;
  let fileInput: HTMLInputElement;
  let errorMessage = '';

  function handleFile(file: File) {
    errorMessage = '';
    if (!isAcceptedMediaType(file)) {
      errorMessage = `"${file.name}" is not a supported audio or video file.`;
      return;
    }
    dispatch('file-selected', { file });
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    dragOver = true;
  }

  function handleDragLeave() {
    dragOver = false;
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragOver = false;
    const file = event.dataTransfer?.files[0];
    if (file) handleFile(file);
  }

  function handleInputChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) handleFile(file);
    input.value = '';
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInput.click();
    }
  }
</script>

<div
  class="dropzone"
  class:dropzone--active={dragOver}
  class:dropzone--disabled={disabled}
  role="button"
  tabindex={disabled ? -1 : 0}
  aria-label="Drop audio or video file here, or click to browse"
  on:dragover={handleDragOver}
  on:dragleave={handleDragLeave}
  on:drop={handleDrop}
  on:click={() => !disabled && fileInput.click()}
  on:keydown={handleKeydown}
>
  <div class="dropzone__icon" aria-hidden="true">
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
    </svg>
  </div>
  <p class="dropzone__text">
    <strong>Drop an audio or video file here</strong><br />
    or <span class="dropzone__link">browse to select</span>
  </p>
  <p class="dropzone__hint">Supports MP3, WAV, OGG, FLAC, MP4, WebM, and more</p>

  {#if errorMessage}
    <p class="dropzone__error" role="alert">{errorMessage}</p>
  {/if}
</div>

<input
  bind:this={fileInput}
  type="file"
  accept={getAcceptAttribute()}
  class="dropzone__input"
  on:change={handleInputChange}
  {disabled}
  aria-hidden="true"
  tabindex="-1"
/>

<style>
  .dropzone {
    border: 2px dashed var(--color-border);
    border-radius: 8px;
    padding: var(--space-8);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s, background-color 0.15s;
    color: var(--color-ink-muted);
  }

  .dropzone:hover,
  .dropzone:focus-visible {
    border-color: var(--color-accent);
    outline: none;
  }

  .dropzone--active {
    border-color: var(--color-accent);
    background-color: color-mix(in srgb, var(--color-accent) 5%, var(--color-paper));
  }

  .dropzone--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .dropzone__icon {
    color: var(--color-ink-muted);
    margin-bottom: var(--space-4);
  }

  .dropzone__text {
    font-family: var(--font-ui);
    font-size: 1rem;
    margin: 0 0 var(--space-2);
    color: var(--color-ink);
    line-height: 1.5;
  }

  .dropzone__hint {
    font-family: var(--font-ui);
    font-size: 0.85rem;
    margin: 0;
  }

  .dropzone__link {
    color: var(--color-accent);
    text-decoration: underline;
  }

  .dropzone__error {
    color: #c0392b;
    font-size: 0.875rem;
    margin-top: var(--space-3);
    font-weight: 600;
  }

  .dropzone__input {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
</style>
