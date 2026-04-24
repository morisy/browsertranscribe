<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import { playerStore, playerActions } from '../stores/player.store';
  import { isVideoFile } from '../utils/media';

  // The bound media element — always exists in DOM, src controlled by store
  let audioEl: HTMLAudioElement;
  let videoEl: HTMLVideoElement;

  $: isVideo = $playerStore.file ? isVideoFile($playerStore.file) : false;

  // Register the active element with the store whenever the video/audio mode changes
  $: activeEl = isVideo ? videoEl : audioEl;
  $: if (activeEl) {
    playerActions.setMediaElement(activeEl);
  }

  // Sync playback rate from store → element
  $: if (activeEl && $playerStore.playbackRate) {
    activeEl.playbackRate = $playerStore.playbackRate;
  }

  function handleTimeUpdate(event: Event) {
    const el = event.currentTarget as HTMLMediaElement;
    playerActions.syncFromElement(el);
  }

  function handlePlay() {
    playerStore.update((s) => ({ ...s, playing: true }));
  }

  function handlePause() {
    playerStore.update((s) => ({ ...s, playing: false }));
  }

  function handleLoadedMetadata(event: Event) {
    const el = event.currentTarget as HTMLMediaElement;
    playerStore.update((s) => ({ ...s, duration: el.duration }));
  }

  function handleError(event: Event) {
    const el = event.currentTarget as HTMLMediaElement;
    const err = el?.error;
    playerActions.reportError(
      err ? `Media error ${err.code}: ${err.message}` : 'Failed to load media'
    );
  }

  onMount(() => {
    // Register whichever element is active at mount time
    playerActions.setMediaElement(isVideo ? videoEl : audioEl);
  });

  onDestroy(() => {
    playerActions.setMediaElement(null);
  });
</script>

<!--
  Both elements always exist in the DOM.
  Only one is visible at a time (video when isVideo, audio is always hidden).
  Keeping both avoids remount timing issues when switching between media types.
  The src="" when objectUrl is null is harmless — browsers ignore empty src.
-->

<!-- svelte-ignore a11y-media-has-caption -->
<video
  bind:this={videoEl}
  class="media-element"
  class:media-element--hidden={!isVideo || !$playerStore.objectUrl}
  src={$playerStore.objectUrl ?? ''}
  on:timeupdate={handleTimeUpdate}
  on:play={handlePlay}
  on:pause={handlePause}
  on:loadedmetadata={handleLoadedMetadata}
  on:error={handleError}
>
  <track kind="captions" />
</video>

<!-- svelte-ignore a11y-media-has-caption -->
<audio
  bind:this={audioEl}
  class="media-element media-element--hidden"
  src={$playerStore.objectUrl ?? ''}
  on:timeupdate={handleTimeUpdate}
  on:play={handlePlay}
  on:pause={handlePause}
  on:loadedmetadata={handleLoadedMetadata}
  on:error={handleError}
></audio>

<style>
  .media-element {
    width: 100%;
    max-height: 200px;
    background: #000;
    display: block;
  }

  .media-element--hidden {
    display: none;
  }
</style>
