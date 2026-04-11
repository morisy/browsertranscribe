<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { parseTime, formatTime } from '../utils/time';
  import { playerStore } from '../stores/player.store';

  export let open = false;

  const dispatch = createEventDispatcher<{
    confirm: { time: number };
    cancel: void;
  }>();

  let inputValue = '';
  let parseError = '';
  let inputEl: HTMLInputElement;

  $: if (open) {
    inputValue = formatTime($playerStore.currentTime);
    parseError = '';
    // Focus input after next tick
    setTimeout(() => inputEl?.focus(), 50);
  }

  function handleConfirm() {
    const parsed = parseTime(inputValue);
    if (parsed === null) {
      parseError = 'Please enter a valid time (e.g. 1:30 or 0:05:30)';
      return;
    }
    dispatch('confirm', { time: parsed });
    open = false;
  }

  function handleCancel() {
    dispatch('cancel');
    open = false;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') handleConfirm();
    if (event.key === 'Escape') handleCancel();
  }
</script>

{#if open}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="modal-overlay" on:click={handleCancel}>
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Go to time"
      tabindex="-1"
      on:click|stopPropagation
    >
      <h2 class="modal__title">Go to time</h2>
      <p class="modal__hint">Enter a time in M:SS or H:MM:SS format</p>

      <input
        bind:this={inputEl}
        bind:value={inputValue}
        class="modal__input"
        class:modal__input--error={parseError}
        type="text"
        placeholder="0:00"
        aria-label="Time"
        on:keydown={handleKeydown}
      />

      {#if parseError}
        <p class="modal__error" role="alert">{parseError}</p>
      {/if}

      <div class="modal__actions">
        <button class="modal__btn modal__btn--cancel" on:click={handleCancel}>
          Cancel
        </button>
        <button class="modal__btn modal__btn--confirm" on:click={handleConfirm}>
          Go
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    background: var(--color-paper-raised);
    border-radius: 8px;
    padding: var(--space-6);
    min-width: 280px;
    max-width: 400px;
    width: 90vw;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.2);
  }

  .modal__title {
    font-family: var(--font-ui);
    font-size: 1.1rem;
    font-weight: 600;
    margin: 0 0 var(--space-2);
    color: var(--color-ink);
  }

  .modal__hint {
    font-family: var(--font-ui);
    font-size: 0.875rem;
    color: var(--color-ink-muted);
    margin: 0 0 var(--space-4);
  }

  .modal__input {
    width: 100%;
    box-sizing: border-box;
    padding: var(--space-2) var(--space-3);
    font-family: var(--font-mono);
    font-size: 1.1rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: var(--color-paper);
    color: var(--color-ink);
    outline: none;
  }

  .modal__input:focus {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent) 25%, transparent);
  }

  .modal__input--error {
    border-color: #c0392b;
  }

  .modal__error {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    color: #c0392b;
    margin: var(--space-2) 0 0;
  }

  .modal__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }

  .modal__btn {
    padding: var(--space-2) var(--space-4);
    border-radius: 4px;
    font-family: var(--font-ui);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid transparent;
    transition: background-color 0.1s;
  }

  .modal__btn--cancel {
    background: transparent;
    border-color: var(--color-border);
    color: var(--color-ink);
  }

  .modal__btn--cancel:hover {
    background: color-mix(in srgb, var(--color-ink) 6%, transparent);
  }

  .modal__btn--confirm {
    background: var(--color-accent);
    color: white;
  }

  .modal__btn--confirm:hover {
    background: var(--color-accent-hover);
  }
</style>
