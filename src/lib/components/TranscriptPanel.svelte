<script lang="ts">
  import { transcriptionStore } from '../stores/transcription.store';
  import EditorComponent from './Editor.svelte';

  export let modelSize: 'tiny' | 'base' | 'small' = 'base';
  export let language: string | null = null;

  $: isTranscribing =
    $transcriptionStore.status === 'loading-model' ||
    $transcriptionStore.status === 'transcribing';
</script>

<div class="transcript-panel">
  <EditorComponent editable={!isTranscribing} />
</div>

<style>
  .transcript-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
  }
</style>
