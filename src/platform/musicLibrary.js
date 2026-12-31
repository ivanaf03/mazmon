import { closeLoop } from './musicLoop.js';

const musicKey = (trackId) => `music-${trackId}`;

export function createMusicLibrary(sound, { manifest }) {
  const cache = sound.game.cache.audio;
  const pending = new Map();

  const isReady = (trackId) => cache.exists(musicKey(trackId));

  async function download(trackId) {
    const { file, loopEnd = Infinity } = manifest.music[trackId];
    const response = await fetch(`${manifest.basePath}${file}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await sound.context.decodeAudioData(await response.arrayBuffer());
    cache.add(musicKey(trackId), closeLoop(sound.context, buffer, loopEnd));
  }

  async function fetchTrack(trackId) {
    try {
      await download(trackId);
    } catch (error) {
      console.warn(`Music "${trackId}" unavailable`, error);
    }
    pending.delete(trackId);
    return isReady(trackId);
  }

  return {
    keyOf: musicKey,
    async load(trackId) {
      if (isReady(trackId)) return true;
      if (!sound.context) return false;
      if (!pending.has(trackId)) pending.set(trackId, fetchTrack(trackId));
      return pending.get(trackId);
    },
    releaseExcept(trackIds) {
      Object.keys(manifest.music)
        .filter((trackId) => !trackIds.includes(trackId))
        .forEach((trackId) => cache.remove(musicKey(trackId)));
    },
  };
}
