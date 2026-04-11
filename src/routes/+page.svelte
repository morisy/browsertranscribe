<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';

  import AudioPlayer from '$lib/components/AudioPlayer.svelte';
  import FileDropzone from '$lib/components/FileDropzone.svelte';
  import Toolbar from '$lib/components/Toolbar.svelte';
  import TranscriptPanel from '$lib/components/TranscriptPanel.svelte';
  import TimePicker from '$lib/components/TimePicker.svelte';
  import ExportMenu from '$lib/components/ExportMenu.svelte';
  import KeyboardShortcutsHelp from '$lib/components/KeyboardShortcutsHelp.svelte';
  import StatusBar from '$lib/components/StatusBar.svelte';

  import { playerStore, playerActions } from '$lib/stores/player.store';
  import { transcriptStore, transcriptActions } from '$lib/stores/transcript.store';
  import { uiStore, uiActions } from '$lib/stores/ui.store';
  import { startAutosave, stopAutosave, manualSave } from '$lib/storage/autosave';
  import { loadFromStorage, STORAGE_KEY_CURRENT } from '$lib/storage/storage.utils';
  import { parseOtr } from '$lib/export/exportOtr';
  import { getActionForEvent } from '$lib/utils/keyboard';

  // Settings for transcription
  let modelSize: 'tiny' | 'base' | 'small' = 'base';
  let language: string | null = null;
  let exportMenuOpen = false;
  let shortcutsHelpOpen = false;

  $: activePanel = $uiStore.activePanel;
  $: timePickerOpen = $uiStore.timePickerOpen;

  // Load saved transcript on startup
  onMount(() => {
    const saved = loadFromStorage(STORAGE_KEY_CURRENT);
    if (saved && saved.text) {
      transcriptActions.loadFromOtr(saved);
      uiActions.enterWorkspace();
    }

    startAutosave();
    window.addEventListener('keydown', handleGlobalKeydown);
    window.addEventListener('beforeunload', handleBeforeUnload);
  });

  onDestroy(() => {
    stopAutosave();
    window.removeEventListener('keydown', handleGlobalKeydown);
    window.removeEventListener('beforeunload', handleBeforeUnload);
  });

  function handleGlobalKeydown(event: KeyboardEvent) {
    // Don't intercept when typing in text inputs (other than the editor)
    const target = event.target as HTMLElement;
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
    if (isInput) return;

    const action = getActionForEvent(event);
    if (!action) return;

    switch (action) {
      case 'play-pause':
        event.preventDefault();
        playerActions.togglePlayPause();
        break;
      case 'rewind':
        event.preventDefault();
        playerActions.rewind();
        break;
      case 'fast-forward':
        event.preventDefault();
        playerActions.fastForward();
        break;
      case 'return-to-start':
        event.preventDefault();
        playerActions.returnToStart();
        break;
      case 'speed-down':
        event.preventDefault();
        playerActions.speedDown();
        break;
      case 'speed-up':
        event.preventDefault();
        playerActions.speedUp();
        break;
      case 'open-timepicker':
        event.preventDefault();
        uiActions.openTimePicker();
        break;
      case 'save':
        event.preventDefault();
        manualSave();
        break;
      // bold, italic, underline, insert-timestamp are handled by Tiptap
    }
  }

  function handleBeforeUnload(event: BeforeUnloadEvent) {
    if (get(transcriptStore).isDirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  function handleFileSelected(event: CustomEvent<{ file: File }>) {
    const { file } = event.detail;
    playerActions.loadFile(file);
    transcriptActions.setMediaFile(file.name, URL.createObjectURL(file));
    uiActions.enterWorkspace();
  }

  function handleTimePickerConfirm(event: CustomEvent<{ time: number }>) {
    playerActions.seek(event.detail.time);
    uiActions.closeTimePicker();
  }

  function handleOtrImport(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const doc = parseOtr(reader.result as string);
        transcriptActions.loadFromOtr(doc);
        uiActions.enterWorkspace();
      } catch {
        alert('Could not read .otr file. It may be corrupted or in an unsupported format.');
      }
    };
    reader.readAsText(file);
    input.value = '';
  }
</script>

<svelte:head>
  <title>oTranscribe</title>
</svelte:head>

<div class="app">
  <!-- Header -->
  <header class="header">
    <a href="/" class="header__logo" aria-label="oTranscribe home">
      <span class="header__logo-text">oTranscribe</span>
    </a>

    <nav class="header__nav" aria-label="Main navigation">
      {#if activePanel === 'workspace'}
        <button
          class="header__btn"
          on:click={() => (exportMenuOpen = !exportMenuOpen)}
          aria-expanded={exportMenuOpen}
          aria-haspopup="menu"
        >
          Export
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        <label class="header__btn" title="Load a saved .otr transcript">
          Open .otr
          <input
            type="file"
            accept=".otr"
            class="sr-only"
            on:change={handleOtrImport}
          />
        </label>
      {/if}

      <button
        class="header__btn header__btn--icon"
        on:click={() => (shortcutsHelpOpen = true)}
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10" />
        </svg>
      </button>
    </nav>
  </header>

  <!-- Main content -->
  <main class="main">
    {#if activePanel === 'welcome'}
      <!-- Welcome / file load screen -->
      <div class="welcome">
        <div class="welcome__hero">
          <h1 class="welcome__title">oTranscribe</h1>
          <p class="welcome__subtitle">
            Privacy-first audio transcription — everything stays in your browser.
          </p>
        </div>

        <div class="welcome__dropzone">
          <FileDropzone on:file-selected={handleFileSelected} />
        </div>

        <div class="welcome__features">
          <div class="feature">
            <strong>AI transcription</strong>
            <p>Whisper-powered automated first draft, processed entirely in your browser</p>
          </div>
          <div class="feature">
            <strong>Keyboard driven</strong>
            <p>Foot-pedal-style controls: Esc to play/pause, F1/F2 to navigate</p>
          </div>
          <div class="feature">
            <strong>Multiple export formats</strong>
            <p>Save as .otr, plain text, or Markdown — no account required</p>
          </div>
        </div>
      </div>
    {:else}
      <!-- Workspace -->
      <div class="workspace">
        <!-- Left: player + controls -->
        <aside class="workspace__sidebar">
          <div class="sidebar__media">
            <AudioPlayer />
            {#if !$playerStore.file}
              <FileDropzone on:file-selected={handleFileSelected} />
            {:else}
              <div class="sidebar__file-info">
                <span class="sidebar__filename">{$playerStore.fileName}</span>
                <button
                  class="sidebar__change-file"
                  on:click={() => {
                    playerActions.unload();
                  }}
                >
                  Change file
                </button>
              </div>
            {/if}
          </div>

          <!-- Transcription settings -->
          <div class="sidebar__settings">
            <label class="setting">
              <span class="setting__label">Model</span>
              <select bind:value={modelSize} class="setting__select">
                <option value="tiny">Tiny (fastest, ~75 MB)</option>
                <option value="base">Base (balanced, ~140 MB)</option>
                <option value="small">Small (accurate, ~461 MB)</option>
              </select>
            </label>
            <label class="setting">
              <span class="setting__label">Language</span>
              <select bind:value={language} class="setting__select">
                <option value={null}>Auto-detect</option>
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="it">Italian</option>
                <option value="pt">Portuguese</option>
                <option value="nl">Dutch</option>
                <option value="pl">Polish</option>
                <option value="ru">Russian</option>
                <option value="zh">Chinese</option>
                <option value="ja">Japanese</option>
                <option value="ar">Arabic</option>
              </select>
            </label>
          </div>
        </aside>

        <!-- Right: editor -->
        <div class="workspace__editor">
          <Toolbar />
          <TranscriptPanel {modelSize} {language} />
          <StatusBar />
        </div>
      </div>
    {/if}
  </main>
</div>

<!-- Modals / overlays -->
<TimePicker
  open={timePickerOpen}
  on:confirm={handleTimePickerConfirm}
  on:cancel={uiActions.closeTimePicker}
/>

<ExportMenu bind:open={exportMenuOpen} />

<KeyboardShortcutsHelp bind:open={shortcutsHelpOpen} />

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  /* Header */
  .header {
    height: var(--header-height);
    background: var(--color-ink);
    color: white;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--space-4);
    flex-shrink: 0;
  }

  .header__logo {
    text-decoration: none;
    color: inherit;
  }

  .header__logo-text {
    font-family: var(--font-ui);
    font-size: 1.1rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .header__nav {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .header__btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-3);
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 4px;
    color: white;
    font-family: var(--font-ui);
    font-size: 0.875rem;
    cursor: pointer;
    transition: background-color 0.1s, border-color 0.1s;
    text-decoration: none;
  }

  .header__btn:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.4);
  }

  .header__btn--icon {
    width: 34px;
    height: 34px;
    padding: 0;
    justify-content: center;
  }

  /* Main */
  .main {
    flex: 1;
    overflow: hidden;
    display: flex;
  }

  /* Welcome screen */
  .welcome {
    flex: 1;
    padding: var(--space-8) var(--space-6);
    max-width: 680px;
    margin: 0 auto;
    width: 100%;
    overflow-y: auto;
  }

  .welcome__hero {
    text-align: center;
    margin-bottom: var(--space-8);
  }

  .welcome__title {
    font-family: var(--font-ui);
    font-size: 2.5rem;
    font-weight: 700;
    color: var(--color-ink);
    margin-bottom: var(--space-2);
    letter-spacing: -0.03em;
  }

  .welcome__subtitle {
    font-size: 1.1rem;
    color: var(--color-ink-muted);
    margin: 0;
  }

  .welcome__dropzone {
    margin-bottom: var(--space-8);
  }

  .welcome__features {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: var(--space-4);
  }

  .feature {
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    font-family: var(--font-ui);
    font-size: 0.875rem;
    color: var(--color-ink-muted);
    line-height: 1.5;
  }

  .feature strong {
    display: block;
    color: var(--color-ink);
    margin-bottom: var(--space-1);
    font-size: 0.9rem;
  }

  /* Workspace */
  .workspace {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  .workspace__sidebar {
    width: 280px;
    flex-shrink: 0;
    border-right: 1px solid var(--color-border);
    background: var(--color-paper-raised);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }

  .sidebar__media {
    padding: var(--space-3);
    border-bottom: 1px solid var(--color-border);
  }

  .sidebar__file-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding-top: var(--space-2);
  }

  .sidebar__filename {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sidebar__change-file {
    font-family: var(--font-ui);
    font-size: 0.75rem;
    color: var(--color-accent);
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .sidebar__settings {
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .setting {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .setting__label {
    font-family: var(--font-ui);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--color-ink-muted);
  }

  .setting__select {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: var(--color-paper);
    color: var(--color-ink);
    font-family: var(--font-ui);
    font-size: 0.875rem;
  }

  .workspace__editor {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  /* Utility */
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
</style>
