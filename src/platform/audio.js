import Phaser from 'phaser';
import { createMusicLibrary } from './musicLibrary.js';

const SILENT = 0;
const FULL = 1;

const effectKey = (name) => `sfx-${name}`;

function createFades(game, durationMs) {
  const fades = new Set();

  function step(time, delta) {
    for (const fade of fades) {
      fade.elapsed += delta;
      const progress = Math.min(FULL, fade.elapsed / durationMs);
      fade.track.level = fade.from + (fade.to - fade.from) * progress;
      fade.apply(fade.track);
      if (progress === FULL) {
        fades.delete(fade);
        fade.onDone?.();
      }
    }
  }

  game.events.on(Phaser.Core.Events.STEP, step);
  return {
    start(track, to, { apply, onDone }) {
      for (const fade of fades) if (fade.track === track) fades.delete(fade);
      fades.add({ track, from: track.level, to, elapsed: 0, apply, onDone });
    },
  };
}

export function createAudio(sound, { manifest, rules, roll }) {
  const cache = sound.game.cache.audio;
  const fades = createFades(sound.game, rules.crossfadeMs);
  const volumes = { music: FULL, effects: FULL };
  const library = createMusicLibrary(sound, { manifest });
  let current = null;
  let wantedId = null;

  const musicVolume = () => rules.musicVolume * volumes.music;
  const applyMusic = (track) =>
    track.sound.setVolume(track.level * manifest.music[track.id].gain * musicVolume());

  function playingCopies(key) {
    return sound.getAll(key).filter((copy) => copy.isPlaying).length;
  }

  function play(name, { steadyPitch = false } = {}) {
    const key = effectKey(name);
    if (sound.locked || !cache.exists(key) || playingCopies(key) >= rules.maxCopies) return;
    const pitch = steadyPitch ? FULL : FULL + (roll() * 2 - 1) * rules.pitchVariation;
    sound.play(key, { volume: rules.effectsVolume * volumes.effects, rate: pitch });
  }

  function fadeOut(track) {
    fades.start(track, SILENT, { apply: applyMusic, onDone: () => track.sound.destroy() });
  }

  function endCurrent() {
    if (current) fadeOut(current);
    current = null;
  }

  function crossfadeTo(trackId) {
    endCurrent();
    const music = sound.add(library.keyOf(trackId), { loop: true, volume: 0 });
    current = { id: trackId, level: SILENT, sound: music };
    music.play();
    fades.start(current, FULL, { apply: applyMusic });
  }

  async function playMusic(trackId) {
    wantedId = trackId;
    const isReady = await library.load(trackId);
    if (isReady && wantedId === trackId && current?.id !== trackId) crossfadeTo(trackId);
  }

  function stopMusic() {
    wantedId = null;
    endCurrent();
  }

  return {
    queueEffects(load) {
      Object.entries(manifest.effects).forEach(([name, file]) =>
        load.audio(effectKey(name), `${manifest.basePath}${file}`),
      );
    },
    prepareMusic: library.load,
    releaseMusicExcept: (trackIds) => library.releaseExcept([...trackIds, current?.id]),
    play,
    playMusic,
    stopMusic,
    setVolumes({ musicVolume: music, effectsVolume: effects }) {
      Object.assign(volumes, { music, effects });
      if (current) applyMusic(current);
    },
  };
}
