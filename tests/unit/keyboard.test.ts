import { describe, it, expect } from 'vitest';
import { matchesShortcut, SHORTCUT_ACTIONS, type ShortcutAction } from '../../src/lib/utils/keyboard';

function makeKeyEvent(
  key: string,
  opts: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean } = {}
): KeyboardEvent {
  return new KeyboardEvent('keydown', {
    key,
    ctrlKey: opts.ctrlKey ?? false,
    metaKey: opts.metaKey ?? false,
    shiftKey: opts.shiftKey ?? false,
    altKey: opts.altKey ?? false,
    bubbles: true
  });
}

describe('matchesShortcut', () => {
  describe('Escape / play-pause', () => {
    it('matches Escape key', () => {
      expect(matchesShortcut(makeKeyEvent('Escape'), 'Escape')).toBe(true);
    });

    it('does not match non-Escape key', () => {
      expect(matchesShortcut(makeKeyEvent('Enter'), 'Escape')).toBe(false);
    });
  });

  describe('F-keys', () => {
    it('matches F1', () => {
      expect(matchesShortcut(makeKeyEvent('F1'), 'F1')).toBe(true);
    });

    it('matches F2', () => {
      expect(matchesShortcut(makeKeyEvent('F2'), 'F2')).toBe(true);
    });

    it('matches F3', () => {
      expect(matchesShortcut(makeKeyEvent('F3'), 'F3')).toBe(true);
    });

    it('matches F4', () => {
      expect(matchesShortcut(makeKeyEvent('F4'), 'F4')).toBe(true);
    });
  });

  describe('Ctrl+digit shortcuts', () => {
    it('matches Ctrl+1', () => {
      expect(matchesShortcut(makeKeyEvent('1', { ctrlKey: true }), 'Ctrl+1')).toBe(true);
    });

    it('matches Ctrl+2', () => {
      expect(matchesShortcut(makeKeyEvent('2', { ctrlKey: true }), 'Ctrl+2')).toBe(true);
    });

    it('matches Ctrl+0', () => {
      expect(matchesShortcut(makeKeyEvent('0', { ctrlKey: true }), 'Ctrl+0')).toBe(true);
    });

    it('does not match digit without Ctrl', () => {
      expect(matchesShortcut(makeKeyEvent('1'), 'Ctrl+1')).toBe(false);
    });
  });

  describe('Mac Cmd key treated as Ctrl', () => {
    it('matches Cmd+1 for Ctrl+1', () => {
      expect(matchesShortcut(makeKeyEvent('1', { metaKey: true }), 'Ctrl+1')).toBe(true);
    });

    it('matches Cmd+S for Ctrl+S', () => {
      expect(matchesShortcut(makeKeyEvent('s', { metaKey: true }), 'Ctrl+s')).toBe(true);
    });
  });

  describe('letter shortcuts', () => {
    it('matches Ctrl+s (case-insensitive)', () => {
      expect(matchesShortcut(makeKeyEvent('s', { ctrlKey: true }), 'Ctrl+s')).toBe(true);
    });

    it('matches Ctrl+S (uppercase key)', () => {
      expect(matchesShortcut(makeKeyEvent('S', { ctrlKey: true }), 'Ctrl+s')).toBe(true);
    });

    it('matches Ctrl+j', () => {
      expect(matchesShortcut(makeKeyEvent('j', { ctrlKey: true }), 'Ctrl+j')).toBe(true);
    });

    it('matches Ctrl+k', () => {
      expect(matchesShortcut(makeKeyEvent('k', { ctrlKey: true }), 'Ctrl+k')).toBe(true);
    });
  });
});

describe('SHORTCUT_ACTIONS', () => {
  const requiredActions: ShortcutAction[] = [
    'play-pause',
    'rewind',
    'fast-forward',
    'return-to-start',
    'speed-down',
    'speed-up',
    'bold',
    'italic',
    'underline',
    'insert-timestamp',
    'open-timepicker',
    'save'
  ];

  it('defines all 12 required actions', () => {
    const definedActions = Object.keys(SHORTCUT_ACTIONS);
    for (const action of requiredActions) {
      expect(definedActions).toContain(action);
    }
  });

  it('each action has at least one shortcut', () => {
    for (const [action, shortcuts] of Object.entries(SHORTCUT_ACTIONS)) {
      expect(shortcuts.length, `${action} should have shortcuts`).toBeGreaterThan(0);
    }
  });
});
