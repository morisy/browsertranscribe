<script lang="ts">
  import { onMount, onDestroy, setContext } from 'svelte';
  import { Editor } from '@tiptap/core';
  import { getExtensions } from '../editor/editor.utils';
  import { transcriptStore, transcriptActions } from '../stores/transcript.store';
  import { playerActions } from '../stores/player.store';

  export let editable = true;

  let editorElement: HTMLElement;
  let tiptapEditor: Editor | null = null;
  let isUpdatingFromStore = false;

  // Provide editor access to child components via context
  setContext('getEditor', () => tiptapEditor);

  onMount(() => {
    tiptapEditor = new Editor({
      element: editorElement,
      extensions: getExtensions((time) => playerActions.seek(time)),
      content: $transcriptStore.content || '<p></p>',
      editable,
      editorProps: {
        attributes: {
          class: 'editor__content',
          'aria-label': 'Transcript editor',
          'aria-multiline': 'true',
          role: 'textbox',
          spellcheck: 'true'
        }
      },
      onUpdate: ({ editor }) => {
        if (isUpdatingFromStore) return;
        const html = editor.getHTML();
        transcriptActions.setContent(html);
      }
    });
  });

  // Sync from store to editor when content is loaded externally (e.g. .otr import)
  $: if (tiptapEditor && !tiptapEditor.isFocused) {
    const storeContent = $transcriptStore.content;
    const editorContent = tiptapEditor.getHTML();
    if (storeContent !== editorContent && storeContent !== '') {
      isUpdatingFromStore = true;
      tiptapEditor.commands.setContent(storeContent, false);
      isUpdatingFromStore = false;
    }
  }

  $: if (tiptapEditor) {
    tiptapEditor.setEditable(editable);
  }

  onDestroy(() => {
    tiptapEditor?.destroy();
    tiptapEditor = null;
  });
</script>

<div class="editor" bind:this={editorElement}></div>

<style>
  .editor {
    flex: 1;
    overflow-y: auto;
    padding: var(--space-6) var(--space-4);
    display: flex;
    flex-direction: column;
  }

  :global(.editor__content) {
    flex: 1;
    max-width: var(--editor-max-width);
    margin: 0 auto;
    width: 100%;
    font-family: var(--font-editor);
    font-size: var(--editor-font-size);
    line-height: var(--editor-line-height);
    color: var(--color-ink);
    outline: none;
    caret-color: var(--color-accent);
  }

  :global(.editor__content p) {
    margin: 0 0 0.75em;
  }

  :global(.editor__content p:last-child) {
    margin-bottom: 0;
  }

  :global(.editor__content .timestamp) {
    display: inline-block;
    font-family: var(--font-mono);
    font-size: 0.75em;
    color: var(--color-timestamp);
    background: color-mix(in srgb, var(--color-timestamp) 10%, transparent);
    padding: 1px 5px;
    border-radius: 3px;
    margin: 0 3px;
    cursor: pointer;
    user-select: none;
    transition: background-color 0.1s;
    vertical-align: middle;
  }

  :global(.editor__content .timestamp:hover) {
    background: color-mix(in srgb, var(--color-timestamp) 20%, transparent);
  }

  :global(.ProseMirror-focused) {
    outline: none;
  }
</style>
