<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { isAcceptedMediaType, getAcceptAttribute } from '../utils/media';

  const dispatch = createEventDispatcher<{ 'file-selected': { file: File } }>();

  export let disabled = false;
  export let compact = false;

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
  class:dropzone--compact={compact}
  role="button"
  tabindex={disabled ? -1 : 0}
  aria-label="Drop audio or video file here, or click to browse"
  on:dragover={handleDragOver}
  on:dragleave={handleDragLeave}
  on:drop={handleDrop}
  on:click={() => !disabled && fileInput.click()}
  on:keydown={handleKeydown}
>
  {#if !compact}
  <div class="dropzone__icon" aria-hidden="true">
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
    </svg>
  </div>
  {/if}
  <p class="dropzone__text">
    {#if compact}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="display:inline;vertical-align:-2px;margin-right:4px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
      Load audio file
    {:else}
      <strong>Drop an audio or video file here</strong><br />
      or <span class="dropzone__link">browse to select</span>
    {/if}
  </p>
  {#if !compact}
  <p class="dropzone__hint">Supports MP3, WAV, OGG, FLAC, MP4, WebM, and more</p>
  {/if}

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
    border: 1.5px dashed var(--gray-2);
    border-radius: var(--radius);
    padding: var(--space-8);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s, background-color 0.15s;
    color: var(--gray-4);
  }

  .dropzone--compact {
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
  }

  .dropzone:hover,
  .dropzone:focus-visible {
    border-color: var(--blue-3);
    background: var(--blue-1);
    outline: none;
  }

  .dropzone--active {
    border-color: var(--blue-3);
    background: var(--blue-1);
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
    font-family: var(--font-sans);
    font-size: 0.9375rem;
    margin: 0 0 var(--space-2);
    color: var(--gray-5);
    line-height: 1.5;
    font-weight: 600;
  }

  .dropzone--compact .dropzone__text {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--gray-4);
  }

  .dropzone__hint {
    font-family: var(--font-sans);
    font-size: 0.8125rem;
    color: var(--gray-3);
    margin: 0;
  }

  .dropzone__link {
    color: var(--blue-4);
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
