<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { transcriptStore } from '../stores/transcript.store';
  import { playerStore } from '../stores/player.store';
  import { buildOtrDocument, downloadOtr } from '../export/exportOtr';
  import { downloadTxt } from '../export/exportTxt';
  import { downloadMd } from '../export/exportMd';

  export let open = false;

  const dispatch = createEventDispatcher<{ close: void }>();

  function close() {
    open = false;
    dispatch('close');
  }

  function baseName(): string {
    const fileName = $transcriptStore.mediaFile;
    if (fileName) {
      return fileName.replace(/\.[^.]+$/, '');
    }
    return `transcript-${new Date().toISOString().slice(0, 10)}`;
  }

  function exportOtr() {
    const doc = buildOtrDocument(
      $transcriptStore.content,
      $transcriptStore.mediaFile,
      $transcriptStore.mediaSource,
      $playerStore.currentTime
    );
    downloadOtr(doc, `${baseName()}.otr`);
    close();
  }

  function exportTxt() {
    downloadTxt($transcriptStore.content, `${baseName()}.txt`);
    close();
  }

  function exportMd() {
    downloadMd($transcriptStore.content, `${baseName()}.md`);
    close();
  }
</script>

{#if open}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="export-overlay" on:click={close}>
    <div
      class="export-menu"
      role="menu"
      aria-label="Export transcript"
      tabindex="-1"
      on:click|stopPropagation
    >
      <p class="export-menu__title">Export transcript</p>

      <button class="export-menu__item" role="menuitem" on:click={exportOtr}>
        <span class="export-menu__format">.otr</span>
        <span class="export-menu__desc">oTranscribe format (preserves timestamps)</span>
      </button>

      <button class="export-menu__item" role="menuitem" on:click={exportTxt}>
        <span class="export-menu__format">.txt</span>
        <span class="export-menu__desc">Plain text</span>
      </button>

      <button class="export-menu__item" role="menuitem" on:click={exportMd}>
        <span class="export-menu__format">.md</span>
        <span class="export-menu__desc">Markdown (preserves bold/italic)</span>
      </button>
    </div>
  </div>
{/if}

<style>
  .export-overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
  }

  .export-menu {
    position: absolute;
    top: 56px;
    right: var(--space-4);
    background: var(--color-paper-raised);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
    min-width: 260px;
    overflow: hidden;
    z-index: 51;
  }

  .export-menu__title {
    font-family: var(--font-ui);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-ink-muted);
    padding: var(--space-3) var(--space-4) var(--space-2);
    margin: 0;
    border-bottom: 1px solid var(--color-border);
  }

  .export-menu__item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-3) var(--space-4);
    border: none;
    background: transparent;
    cursor: pointer;
    text-align: left;
    transition: background-color 0.1s;
  }

  .export-menu__item:hover {
    background: color-mix(in srgb, var(--color-ink) 5%, transparent);
  }

  .export-menu__format {
    font-family: var(--font-mono);
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-accent);
    min-width: 32px;
  }

  .export-menu__desc {
    font-family: var(--font-ui);
    font-size: 0.875rem;
    color: var(--color-ink);
  }
</style>
