<script lang="ts">
  export let open = false;

  const shortcuts = [
    { action: 'Play / Pause', keys: ['Esc'] },
    { action: 'Rewind 1.5s', keys: ['F1', 'Ctrl+1'] },
    { action: 'Fast forward 1.5s', keys: ['F2', 'Ctrl+2'] },
    { action: 'Return to start', keys: ['Ctrl+0'] },
    { action: 'Speed down', keys: ['F3', 'Ctrl+3'] },
    { action: 'Speed up', keys: ['F4', 'Ctrl+4'] },
    { action: 'Bold', keys: ['Ctrl+B'] },
    { action: 'Italic', keys: ['Ctrl+I'] },
    { action: 'Underline', keys: ['Ctrl+U'] },
    { action: 'Insert timestamp', keys: ['Ctrl+J'] },
    { action: 'Go to time', keys: ['Ctrl+K'] },
    { action: 'Save', keys: ['Ctrl+S'] }
  ];
</script>

{#if open}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="modal-overlay" on:click={() => (open = false)}>
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      tabindex="-1"
      on:click|stopPropagation
    >
      <div class="modal__header">
        <h2 class="modal__title">Keyboard shortcuts</h2>
        <button
          class="modal__close"
          on:click={() => (open = false)}
          aria-label="Close"
        >×</button>
      </div>

      <table class="shortcuts-table" aria-label="Keyboard shortcuts list">
        <thead>
          <tr>
            <th scope="col">Action</th>
            <th scope="col">Shortcut</th>
          </tr>
        </thead>
        <tbody>
          {#each shortcuts as { action, keys }}
            <tr>
              <td>{action}</td>
              <td>
                {#each keys as key, i}
                  {#if i > 0}<span class="shortcuts-table__sep"> / </span>{/if}
                  <kbd class="kbd">{key}</kbd>
                {/each}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>

      <p class="modal__note">
        On Mac, <kbd class="kbd">Ctrl</kbd> shortcuts also work with <kbd class="kbd">⌘ Cmd</kbd>.
      </p>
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
    max-width: 480px;
    width: 90vw;
    max-height: 80vh;
    overflow-y: auto;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.2);
  }

  .modal__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-4);
  }

  .modal__title {
    font-family: var(--font-ui);
    font-size: 1.1rem;
    font-weight: 600;
    margin: 0;
    color: var(--color-ink);
  }

  .modal__close {
    background: transparent;
    border: none;
    font-size: 1.4rem;
    cursor: pointer;
    color: var(--color-ink-muted);
    padding: 0 var(--space-1);
    line-height: 1;
  }

  .modal__close:hover {
    color: var(--color-ink);
  }

  .shortcuts-table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--font-ui);
    font-size: 0.875rem;
  }

  .shortcuts-table th {
    text-align: left;
    padding: var(--space-2) var(--space-3);
    border-bottom: 2px solid var(--color-border);
    color: var(--color-ink-muted);
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .shortcuts-table td {
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--color-border);
    color: var(--color-ink);
  }

  .shortcuts-table__sep {
    color: var(--color-ink-muted);
    margin: 0 2px;
  }

  .kbd {
    display: inline-block;
    font-family: var(--font-mono);
    font-size: 0.75rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-bottom-width: 2px;
    border-radius: 3px;
    padding: 1px 5px;
    white-space: nowrap;
  }

  .modal__note {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    margin-top: var(--space-4);
    margin-bottom: 0;
  }
</style>
