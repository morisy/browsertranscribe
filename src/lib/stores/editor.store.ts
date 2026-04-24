import { writable } from 'svelte/store';
import type { Editor } from '@tiptap/core';

/**
 * Holds the active Tiptap editor instance.
 * Set by Editor.svelte on mount; read by Toolbar.svelte and anywhere
 * that needs to issue editor commands (e.g. insert timestamp).
 * Using a store instead of Svelte context because Toolbar and Editor
 * are siblings, not parent-child, so context is not accessible.
 */
export const editorStore = writable<Editor | null>(null);
