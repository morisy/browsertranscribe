export type ShortcutAction =
  | 'play-pause'
  | 'rewind'
  | 'fast-forward'
  | 'return-to-start'
  | 'speed-down'
  | 'speed-up'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'insert-timestamp'
  | 'open-timepicker'
  | 'save';

/**
 * Maps each action to its keyboard shortcut(s).
 * Ctrl is used on all platforms; matchesShortcut also accepts Cmd (metaKey) as Ctrl.
 */
export const SHORTCUT_ACTIONS: Record<ShortcutAction, string[]> = {
  'play-pause':       ['Escape'],
  'rewind':           ['F1', 'Ctrl+1'],
  'fast-forward':     ['F2', 'Ctrl+2'],
  'return-to-start':  ['Ctrl+0'],
  'speed-down':       ['F3', 'Ctrl+3'],
  'speed-up':         ['F4', 'Ctrl+4'],
  'bold':             ['Ctrl+b'],
  'italic':           ['Ctrl+i'],
  'underline':        ['Ctrl+u'],
  'insert-timestamp': ['Ctrl+j'],
  'open-timepicker':  ['Ctrl+k'],
  'save':             ['Ctrl+s']
};

/**
 * Test whether a KeyboardEvent matches a shortcut string.
 *
 * Shortcut format: 'Key', 'Fx', 'Ctrl+key'
 * Ctrl and Cmd (metaKey) are treated as equivalent.
 */
export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut.split('+');

  if (parts.length === 1) {
    // Simple key, no modifier (e.g. 'Escape', 'F1')
    return event.key === shortcut && !event.ctrlKey && !event.metaKey && !event.altKey;
  }

  if (parts.length === 2 && parts[0] === 'Ctrl') {
    const key = parts[1].toLowerCase();
    const modifierActive = event.ctrlKey || event.metaKey;
    return modifierActive && event.key.toLowerCase() === key;
  }

  return false;
}

/**
 * Find the ShortcutAction for a given keyboard event.
 * Returns null if no action matches.
 */
export function getActionForEvent(event: KeyboardEvent): ShortcutAction | null {
  for (const [action, shortcuts] of Object.entries(SHORTCUT_ACTIONS)) {
    for (const shortcut of shortcuts) {
      if (matchesShortcut(event, shortcut)) {
        return action as ShortcutAction;
      }
    }
  }
  return null;
}
