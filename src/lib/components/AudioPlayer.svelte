<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { playerStore, playerActions } from '../stores/player.store';
  import { isVideoFile } from '../utils/media';

  let mediaElement: HTMLMediaElement;
  let isVideo = false;

  $: if ($playerStore.file) {
    isVideo = isVideoFile($playerStore.file);
  }

  $: if (mediaElement && $playerStore.objectUrl) {
    mediaElement.src = $playerStore.objectUrl;
    mediaElement.playbackRate = $playerStore.playbackRate;
    playerActions.setMediaElement(mediaElement);
  }

  $: if (mediaElement) {
    mediaElement.playbackRate = $playerStore.playbackRate;
  }

  function handleTimeUpdate() {
    playerActions.syncFromElement(mediaElement);
  }

  function handlePlay() {
    playerStore.update((s) => ({ ...s, playing: true }));
  }

  function handlePause() {
    playerStore.update((s) => ({ ...s, playing: false }));
  }

  function handleLoadedMetadata() {
    playerStore.update((s) => ({
      ...s,
      duration: mediaElement.duration
    }));
  }

  function handleError() {
    const err = mediaElement?.error;
    playerActions.reportError(
      err ? `Media error ${err.code}: ${err.message}` : 'Failed to load media'
    );
  }

  onMount(() => {
    playerActions.setMediaElement(mediaElement);
  });

  onDestroy(() => {
    playerActions.setMediaElement(null);
  });
</script>

{#if $playerStore.objectUrl}
  {#if isVideo}
    <!-- svelte-ignore a11y-media-has-caption -->
    <video
      bind:this={mediaElement}
      class="media-element media-element--video"
      src={$playerStore.objectUrl}
      on:timeupdate={handleTimeUpdate}
      on:play={handlePlay}
      on:pause={handlePause}
      on:loadedmetadata={handleLoadedMetadata}
      on:error={handleError}
      controls={false}
    >
      <track kind="captions" />
    </video>
  {:else}
    <!-- svelte-ignore a11y-media-has-caption -->
    <audio
      bind:this={mediaElement}
      class="media-element media-element--audio"
      src={$playerStore.objectUrl}
      on:timeupdate={handleTimeUpdate}
      on:play={handlePlay}
      on:pause={handlePause}
      on:loadedmetadata={handleLoadedMetadata}
      on:error={handleError}
    ></audio>
  {/if}
{/if}

<style>
  .media-element--video {
    width: 100%;
    max-height: 240px;
    background: #000;
    display: block;
  }

  .media-element--audio {
    display: none;
  }
</style>
