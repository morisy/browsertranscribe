import { writable } from 'svelte/store';

interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface UIState {
  timePickerOpen: boolean;
  exportMenuOpen: boolean;
  shortcutsHelpOpen: boolean;
  settingsOpen: boolean;
  confirmDialog: { open: boolean; config: ConfirmDialogConfig | null };
  activePanel: 'welcome' | 'workspace';
}

const DEFAULT_STATE: UIState = {
  timePickerOpen: false,
  exportMenuOpen: false,
  shortcutsHelpOpen: false,
  settingsOpen: false,
  confirmDialog: { open: false, config: null },
  activePanel: 'welcome'
};

export const uiStore = writable<UIState>({ ...DEFAULT_STATE });

export const uiActions = {
  openTimePicker(): void {
    uiStore.update((s) => ({ ...s, timePickerOpen: true }));
  },

  closeTimePicker(): void {
    uiStore.update((s) => ({ ...s, timePickerOpen: false }));
  },

  toggleExportMenu(): void {
    uiStore.update((s) => ({ ...s, exportMenuOpen: !s.exportMenuOpen }));
  },

  closeExportMenu(): void {
    uiStore.update((s) => ({ ...s, exportMenuOpen: false }));
  },

  openShortcutsHelp(): void {
    uiStore.update((s) => ({ ...s, shortcutsHelpOpen: true }));
  },

  closeShortcutsHelp(): void {
    uiStore.update((s) => ({ ...s, shortcutsHelpOpen: false }));
  },

  openSettings(): void {
    uiStore.update((s) => ({ ...s, settingsOpen: true }));
  },

  closeSettings(): void {
    uiStore.update((s) => ({ ...s, settingsOpen: false }));
  },

  enterWorkspace(): void {
    uiStore.update((s) => ({ ...s, activePanel: 'workspace' }));
  },

  exitWorkspace(): void {
    uiStore.update((s) => ({ ...s, activePanel: 'welcome' }));
  },

  confirm(config: ConfirmDialogConfig): void {
    uiStore.update((s) => ({
      ...s,
      confirmDialog: { open: true, config }
    }));
  },

  closeConfirm(): void {
    uiStore.update((s) => ({
      ...s,
      confirmDialog: { open: false, config: null }
    }));
  }
};
