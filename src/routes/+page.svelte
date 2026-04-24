<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';

  import AudioPlayer from '$lib/components/AudioPlayer.svelte';
  import FileDropzone from '$lib/components/FileDropzone.svelte';
  import Toolbar from '$lib/components/Toolbar.svelte';
  import TranscriptPanel from '$lib/components/TranscriptPanel.svelte';
  import TranscriptHistory from '$lib/components/TranscriptHistory.svelte';
  import TranscriptionProgress from '$lib/components/TranscriptionProgress.svelte';
  import TimePicker from '$lib/components/TimePicker.svelte';
  import KeyboardShortcutsHelp from '$lib/components/KeyboardShortcutsHelp.svelte';
  import StatusBar from '$lib/components/StatusBar.svelte';

  import { playerStore, playerActions } from '$lib/stores/player.store';
  import { transcriptStore, transcriptActions } from '$lib/stores/transcript.store';
  import { transcriptionStore, transcriptionActions } from '$lib/stores/transcription.store';
  import { editorStore } from '$lib/stores/editor.store';
  import { uiStore, uiActions } from '$lib/stores/ui.store';
  import { startAutosave, stopAutosave, manualSave } from '$lib/storage/autosave';
  import { loadFromStorage, STORAGE_KEY_CURRENT } from '$lib/storage/storage.utils';
  import { parseOtr, downloadOtr } from '$lib/export/exportOtr';
  import { downloadTxt } from '$lib/export/exportTxt';
  import { downloadMd } from '$lib/export/exportMd';
  import { getActionForEvent } from '$lib/utils/keyboard';
  import { getTranscriptionSupport } from '$lib/utils/browser';
  import type { OtrBackup } from '$lib/../types/otr';

  let modelSize: 'tiny' | 'base' | 'small' = 'base';
  let language: string | null = null;
  let shortcutsHelpOpen = false;
  let historyComponent: TranscriptHistory;

  const transcriptionSupport = getTranscriptionSupport();

  $: activePanel = $uiStore.activePanel;
  $: timePickerOpen = $uiStore.timePickerOpen;
  $: hasFile = $playerStore.file !== null;
  $: isTranscribing =
    $transcriptionStore.status === 'loading-model' ||
    $transcriptionStore.status === 'transcribing';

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
        historyComponent?.refresh();
        break;
      case 'insert-timestamp': {
        event.preventDefault();
        const ed = get(editorStore);
        if (ed) {
          ed.commands.insertTimestamp(get(playerStore).currentTime);
        }
        break;
      }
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
    const objectUrl = get(playerStore).objectUrl ?? '';
    transcriptActions.setMediaFile(file.name, objectUrl);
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
        historyComponent?.refresh();
      } catch {
        alert('Could not read .otr file. It may be corrupted or in an unsupported format.');
      }
    };
    reader.readAsText(file);
    input.value = '';
  }

  function handleRestoreBackup(event: CustomEvent<{ backup: OtrBackup }>) {
    transcriptActions.loadFromOtr(event.detail.backup.document);
    uiActions.enterWorkspace();
  }

  function startTranscription() {
    if ($playerStore.file) {
      transcriptionActions.startTranscription($playerStore.file, modelSize, language);
    }
  }

  function handleExportOtr() {
    const doc = get(transcriptStore);
    const player = get(playerStore);
    downloadOtr({
      text: doc.content,
      media: player.fileName ?? '',
      'media-source': '',
      'media-time': player.currentTime
    });
  }

  function handleExportTxt() {
    downloadTxt(get(transcriptStore).content);
  }

  function handleExportMd() {
    downloadMd(get(transcriptStore).content);
  }
</script>

<svelte:head>
  <title>oTranscribe</title>
</svelte:head>

<!-- =====================================================================
     TOP NAV
     ===================================================================== -->
<header class="topnav">
  <a href="/" class="topnav__brand" aria-label="oTranscribe home">oTranscribe</a>

  <nav class="topnav__nav" aria-label="Main navigation">
    <button class="topnav__btn" aria-label="Language" title="Language (English)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM3.5 12c0-.546.052-1.08.15-1.599 0 0 1.63 1.1 2.35 1.1.87 0 .9 1.8 1.5 2.15.4.24.5 1 .35 1.35-.25.6.25 1.25.45 1.45.1.1.15.3.15.45v1.2c0 .15.15.3.3.3.06 0 .12-.03.17-.07A8.5 8.5 0 0 1 3.5 12Zm8.5 8.5a8.48 8.48 0 0 1-3-.55v-.6c0-.75-.4-1.4-1-1.75-.4-.25-.65-.8-.5-1.3.25-.85-.25-1.75-1.1-2-.5-.15-.75-.7-.5-1.2.3-.6 1-.75 1.5-.35.5.35 1.2.2 1.5-.3.3-.5.1-1.15-.45-1.4-.4-.2-.7-.55-.8-1l-.25-.9a.75.75 0 0 0-1-.55c-1 .4-2.4-.2-2.7-1.3-.15-.5.1-1.05.6-1.25.9-.35 1.8-.6 2.75-.75 0 0 .4.2.75.2s.75-.1 1.05-.25c.3-.15.4-.5.25-.8a.75.75 0 0 0-.4-.4c1.3-.35 2.65-.4 3.95-.1v.65c0 1.1.9 2 2 2h.6c.5 0 .9.25 1.15.65.3.5.1 1.15-.4 1.45-.5.3-.65.95-.35 1.45.15.25.4.4.65.4a1 1 0 0 1 1 1v.25c0 .3-.1.55-.3.75l-1.2 1.2c-.4.4-.95.6-1.5.55l-1.55-.1c-.4-.05-.75.25-.9.6l-.55 1.3a1.25 1.25 0 0 0 .2 1.35l.45.5A8.5 8.5 0 0 1 12 20.5Z"/>
      </svg>
      English
    </button>

    <button
      class="topnav__btn"
      on:click={() => (shortcutsHelpOpen = true)}
      aria-label="Keyboard shortcuts"
      title="Keyboard shortcuts"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10" />
      </svg>
      Help
    </button>

    <a
      class="topnav__btn"
      href="https://github.com/oTranscribe/oTranscribe/issues"
      target="_blank"
      rel="noopener noreferrer"
      title="Give feedback"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0Zm0 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.92 6.085c.081-.16.19-.299.34-.398.145-.097.371-.187.74-.187.28 0 .553.087.738.225A.613.613 0 0 1 9 6.25c0 .177-.04.264-.077.318a.956.956 0 0 1-.277.245c-.076.051-.158.1-.258.161l-.007.004a7.728 7.728 0 0 0-.313.195 2.416 2.416 0 0 0-.692.661.75.75 0 0 0 1.248.832.956.956 0 0 1 .276-.245c.077-.051.158-.1.258-.161l.007-.004a7.728 7.728 0 0 0 .313-.195c.225-.15.48-.331.692-.661.237-.362.42-.792.42-1.332 0-.77-.385-1.418-.913-1.816-.52-.388-1.227-.6-1.971-.6-.744 0-1.344.208-1.788.66a2.347 2.347 0 0 0-.614 1.07.75.75 0 0 0 1.442.43c.043-.145.1-.26.166-.333ZM7 12a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z"/>
      </svg>
      Feedback
    </a>
  </nav>
</header>

<!-- =====================================================================
     THREE-COLUMN BODY
     ===================================================================== -->
<div class="app-body">

  <!-- ---- LEFT SIDEBAR ---- -->
  <aside class="side" aria-label="Transcripts">

    {#if activePanel === 'workspace'}
    <div class="side__section">
      <FileDropzone on:file-selected={handleFileSelected} compact />
    </div>

    <div class="side__section side__section--row">
      <label class="side__link">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        Open .otr file
        <input type="file" accept=".otr" class="sr-only" on:change={handleOtrImport} />
      </label>
    </div>
    {/if}

    <div class="side__heading">
      <span>Transcript history</span>
      <span class="side__hint">Ctrl+S to save</span>
    </div>

    <TranscriptHistory bind:this={historyComponent} on:restore={handleRestoreBackup} />

  </aside>

  <!-- ---- CENTER ---- -->
  <main class="center">

    {#if activePanel === 'welcome'}
      <div class="welcome">
        <div class="welcome__hero">
          <h1 class="welcome__title">oTranscribe</h1>
          <p class="welcome__subtitle">Privacy-first transcription — everything stays in your browser.</p>
        </div>
        <div class="welcome__dropzone">
          <FileDropzone on:file-selected={handleFileSelected} />
        </div>
        <div class="welcome__tips">
          <p class="tip"><kbd>Esc</kbd> Play / pause</p>
          <p class="tip"><kbd>F1</kbd> Rewind 1.5 s</p>
          <p class="tip"><kbd>F2</kbd> Fast-forward 1.5 s</p>
          <p class="tip"><kbd>Ctrl+J</kbd> Insert timestamp</p>
          <p class="tip"><kbd>Ctrl+S</kbd> Save</p>
        </div>
      </div>

    {:else}
      <div class="workspace">
        <AudioPlayer />
        <Toolbar />
        <div class="workspace__editor">
          <TranscriptPanel {modelSize} {language} />
        </div>
        <StatusBar />
      </div>
    {/if}

  </main>

  <!-- ---- RIGHT RAIL ---- -->
  {#if activePanel === 'workspace'}
  <aside class="rail" aria-label="Actions">

    <div class="rail-section">
      <h3 class="rail-heading">Audio file</h3>
      {#if hasFile}
        <p class="rail-filename">{$playerStore.fileName}</p>
        <button class="rail-action" on:click={() => playerActions.unload()}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"/>
          </svg>
          Change file
        </button>
      {:else if $transcriptStore.mediaFile}
        <div class="rail-load-hint">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style="flex-shrink:0;color:var(--blue-3)">
            <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm7-3.25v2.5h2.25a.75.75 0 0 1 0 1.5H8.5v2.25a.75.75 0 0 1-1.5 0V8.75H4.75a.75.75 0 0 1 0-1.5H7V4.75a.75.75 0 0 1 1.5 0Z"/>
          </svg>
          <div>
            <p class="rail-load-hint__label">Load to continue:</p>
            <p class="rail-load-hint__filename">{$transcriptStore.mediaFile}</p>
          </div>
        </div>
        <FileDropzone on:file-selected={handleFileSelected} compact />
      {:else}
        <p class="rail-hint" style="margin:0">No file loaded.</p>
        <FileDropzone on:file-selected={handleFileSelected} compact />
      {/if}
    </div>

    <div class="rail-section">
      <h3 class="rail-heading">Export</h3>
      <div class="rail-actions">
        <button class="rail-action" on:click={handleExportOtr}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"/><path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06Z"/>
          </svg>
          Save as .otr
        </button>
        <button class="rail-action" on:click={handleExportTxt}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"/><path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06Z"/>
          </svg>
          Export as plain text
        </button>
        <button class="rail-action" on:click={handleExportMd}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"/><path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06Z"/>
          </svg>
          Export as Markdown
        </button>
      </div>
    </div>

    <div class="rail-section">
      <h3 class="rail-heading">Auto-transcribe</h3>

      {#if transcriptionSupport === 'supported'}
        <TranscriptionProgress />

        {#if $transcriptionStore.status === 'idle'}
          <div class="rail-fields">
            <label class="rail-field">
              <span class="rail-field__label">Model</span>
              <select bind:value={modelSize} class="rail-field__select">
                <option value="tiny">Tiny (fastest, ~75 MB)</option>
                <option value="base">Base (balanced, ~140 MB)</option>
                <option value="small">Small (accurate, ~461 MB)</option>
              </select>
            </label>
            <label class="rail-field">
              <span class="rail-field__label">Language</span>
              <select bind:value={language} class="rail-field__select">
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

          <button
            class="btn-primary"
            on:click={startTranscription}
            disabled={!hasFile || isTranscribing}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
            Generate transcript
          </button>
          <p class="rail-hint">Whisper AI — runs entirely in your browser.</p>
        {/if}

      {:else}
        <div class="browser-warning">
          <div class="browser-warning__icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
              <path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/>
            </svg>
          </div>
          <div class="browser-warning__body">
            {#if transcriptionSupport === 'safari'}
              <p class="browser-warning__title">Not supported in Safari</p>
              <p class="browser-warning__text">
                AI transcription requires Chrome, Edge, or another Chromium-based browser due to known bugs in Safari's WebAssembly runtime.
              </p>
            {:else if transcriptionSupport === 'firefox'}
              <p class="browser-warning__title">Not supported in Firefox</p>
              <p class="browser-warning__text">
                AI transcription requires Chrome, Edge, or another Chromium-based browser. Firefox lacks the WebGPU support needed to run Whisper reliably.
              </p>
            {:else}
              <p class="browser-warning__title">Browser not supported</p>
              <p class="browser-warning__text">
                AI transcription is only supported in Chrome, Edge, and other Chromium-based browsers.
              </p>
            {/if}
            <p class="browser-warning__manual">
              Manual transcription works in any browser — use <kbd>Esc</kbd> to play/pause while you type.
            </p>
          </div>
        </div>
      {/if}
    </div>

  </aside>
  {/if}

</div>

<!-- Modals -->
<TimePicker
  open={timePickerOpen}
  on:confirm={handleTimePickerConfirm}
  on:cancel={uiActions.closeTimePicker}
/>

<KeyboardShortcutsHelp bind:open={shortcutsHelpOpen} />

<style>
  /* ---- Top nav ---------------------------------------------------------- */
  .topnav {
    position: sticky;
    top: 0;
    z-index: var(--z-navigation);
    height: var(--topnav-height);
    background: var(--white);
    border-bottom: 1px solid var(--gray-2);
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 16px;
    box-shadow: var(--shadow-2);
  }

  .topnav__brand {
    font-family: var(--font-sans);
    font-weight: 700;
    font-size: 1.125rem;
    color: var(--gray-5);
    text-decoration: none;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }

  .topnav__nav {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-left: auto;
  }

  .topnav__btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: var(--radius-sm);
    background: none;
    border: none;
    color: var(--gray-4);
    font-family: var(--font-sans);
    font-weight: 600;
    font-size: 0.875rem;
    cursor: pointer;
    text-decoration: none;
    white-space: nowrap;
  }

  .topnav__btn:hover {
    background: var(--gray-1);
    color: var(--gray-5);
    text-decoration: none;
  }

  /* ---- Three-column body ----------------------------------------------- */
  .app-body {
    display: grid;
    grid-template-columns: var(--left-sidebar-width) minmax(0, 1fr) var(--right-sidebar-width);
    min-height: calc(100vh - var(--topnav-height));
    background: var(--gray-1);
  }

  /* When no right rail (welcome screen), just two columns */
  .app-body:not(:has(.rail)) {
    grid-template-columns: var(--left-sidebar-width) minmax(0, 1fr);
  }

  /* ---- Left sidebar ----------------------------------------------------- */
  .side {
    position: sticky;
    top: var(--topnav-height);
    height: calc(100vh - var(--topnav-height));
    overflow-y: auto;
    background: var(--white);
    border-right: 1px solid var(--gray-2);
    padding: 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  .side__section {
    padding: 4px 0 10px;
    border-bottom: 1px solid var(--gray-1);
    margin-bottom: 4px;
  }

  .side__section--row {
    display: flex;
  }

  .side__link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 8px;
    border-radius: var(--radius-sm);
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--gray-4);
    cursor: pointer;
    width: 100%;
    border: none;
    background: none;
    font-family: var(--font-sans);
  }

  .side__link:hover {
    background: var(--blue-1);
    color: var(--blue-5);
  }

  .side__heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px 4px;
    font-size: 0.6875rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--gray-3);
  }

  .side__hint {
    font-family: var(--font-mono);
    font-size: 0.625rem;
    font-weight: 600;
    text-transform: none;
    letter-spacing: 0;
  }

  /* ---- Center ----------------------------------------------------------- */
  .center {
    display: flex;
    flex-direction: column;
  }

  .welcome {
    padding: 48px 24px;
    max-width: 560px;
    margin: 0 auto;
    width: 100%;
  }

  .welcome__hero {
    text-align: center;
    margin-bottom: 28px;
  }

  .welcome__title {
    font-size: 2rem;
    font-weight: 700;
    color: var(--gray-5);
    margin-bottom: 8px;
    letter-spacing: -0.02em;
  }

  .welcome__subtitle {
    font-size: 1rem;
    color: var(--gray-4);
    margin: 0;
  }

  .welcome__dropzone {
    margin-bottom: 20px;
  }

  .welcome__tips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    padding: 14px 16px;
    background: var(--white);
    border-radius: var(--radius);
    border: 1px solid var(--gray-2);
  }

  .tip {
    font-size: 0.8125rem;
    color: var(--gray-4);
    margin: 0;
    font-family: var(--font-sans);
  }

  .tip kbd {
    display: inline-block;
    padding: 1px 5px;
    background: var(--gray-1);
    border: 1px solid var(--gray-2);
    border-bottom-width: 2px;
    border-radius: 3px;
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    color: var(--gray-5);
  }

  .workspace {
    display: flex;
    flex-direction: column;
    flex: 1;
    height: calc(100vh - var(--topnav-height));
    overflow: hidden;
    background: var(--white);
  }

  .workspace__editor {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  /* ---- Right rail ------------------------------------------------------- */
  .rail {
    position: sticky;
    top: var(--topnav-height);
    height: calc(100vh - var(--topnav-height));
    overflow-y: auto;
    overflow-x: hidden;
    background: var(--white);
    border-left: 1px solid var(--gray-2);
    padding: 12px;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .rail-section {
    padding: 12px 0;
    border-bottom: 1px solid var(--gray-1);
  }

  .rail-section:last-child {
    border-bottom: none;
  }

  .rail-heading {
    font-size: 0.6875rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--gray-3);
    margin: 0 0 8px;
  }

  .rail-filename {
    font-size: 0.8125rem;
    color: var(--gray-5);
    font-weight: 600;
    word-break: break-all;
    margin: 0 0 6px;
  }

  .rail-actions {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .rail-action {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 8px;
    border-radius: var(--radius-sm);
    border: none;
    background: none;
    color: var(--gray-5);
    font-family: var(--font-sans);
    font-weight: 600;
    font-size: 0.875rem;
    cursor: pointer;
    text-align: left;
    width: 100%;
  }

  .rail-action:hover {
    background: var(--blue-1);
    color: var(--blue-5);
  }

  .rail-fields {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 12px;
  }

  .rail-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .rail-field__label {
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--gray-3);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .rail-field__select {
    padding: 5px 8px;
    border: 1px solid var(--gray-2);
    border-radius: var(--radius-sm);
    background: var(--white);
    color: var(--gray-5);
    font-family: var(--font-sans);
    font-size: 0.875rem;
    width: 100%;
  }

  .btn-primary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    padding: 7px 12px;
    border-radius: var(--radius);
    border: 1px solid var(--blue-4);
    background: var(--blue-3);
    box-shadow: 0 2px 0 0 var(--blue-4);
    color: var(--white);
    font-family: var(--font-sans);
    font-weight: 600;
    font-size: 0.875rem;
    cursor: pointer;
    min-height: 34px;
  }

  .btn-primary:hover:not(:disabled) {
    filter: brightness(1.05);
  }

  .btn-primary:active:not(:disabled) {
    transform: translateY(1px);
    box-shadow: 0 1px 0 0 var(--blue-4);
  }

  .btn-primary:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    box-shadow: none;
  }

  .rail-hint {
    font-size: 0.75rem;
    color: var(--gray-3);
    margin: 8px 0 0;
    line-height: 1.4;
  }

  /* ---- Load hint (no file loaded but transcript exists) ----------------- */
  .rail-load-hint {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 8px 10px;
    margin-bottom: 8px;
    background: var(--blue-1);
    border-radius: var(--radius-sm);
    border-left: 3px solid var(--blue-3);
  }

  .rail-load-hint__label {
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--blue-4);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 0 0 2px;
  }

  .rail-load-hint__filename {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--blue-5);
    margin: 0;
    word-break: break-all;
  }

  /* ---- Browser compatibility warning ----------------------------------- */
  .browser-warning {
    display: flex;
    gap: 10px;
    padding: 10px;
    background: var(--yellow-1);
    border: 1px solid var(--yellow-2);
    border-left: 3px solid var(--yellow-3);
    border-radius: var(--radius-sm);
  }

  .browser-warning__icon {
    flex-shrink: 0;
    color: var(--yellow-4);
    margin-top: 1px;
  }

  .browser-warning__body {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  .browser-warning__title {
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--yellow-5);
    margin: 0;
  }

  .browser-warning__text {
    font-size: 0.8125rem;
    color: var(--yellow-5);
    line-height: 1.45;
    margin: 0;
  }

  .browser-warning__manual {
    font-size: 0.75rem;
    color: var(--gray-4);
    margin: 4px 0 0;
    line-height: 1.4;
  }

  .browser-warning__manual kbd {
    display: inline-block;
    padding: 1px 4px;
    background: var(--white);
    border: 1px solid var(--gray-2);
    border-bottom-width: 2px;
    border-radius: 3px;
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    color: var(--gray-5);
  }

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
