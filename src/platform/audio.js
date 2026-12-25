import Phaser from 'phaser';

const SILENT = 0;
const FULL = 1;

const effectKey = (name) => `sfx-${name}`;
const musicKey = (trackId) => `music-${trackId}`;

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
  let current = null;

  const musicVolume = () => rules.musicVolume * volumes.music;
  const applyMusic = (track) => track.sound.setVolume(track.level * musicVolume());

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

  function playMusic(trackId) {
    if (current?.id === trackId) return;
    if (current) fadeOut(current);
    current = null;
    const key = musicKey(trackId);
    if (!cache.exists(key)) return;
    const track = { id: trackId, level: SILENT, sound: sound.add(key, { loop: true, volume: 0 }) };
    track.sound.play();
    fades.start(track, FULL, { apply: applyMusic });
    current = track;
  }

  return {
    queueEffects(load) {
      Object.entries(manifest.effects).forEach(([name, file]) =>
        load.audio(effectKey(name), `${manifest.basePath}${file}`),
      );
    },
    queueMusic(load, trackId) {
      const file = manifest.music[trackId];
      if (file && !cache.exists(musicKey(trackId)))
        load.audio(musicKey(trackId), `${manifest.basePath}${file}`);
    },
    releaseMusicExcept(trackIds) {
      Object.keys(manifest.music)
        .filter((trackId) => !trackIds.includes(trackId) && trackId !== current?.id)
        .forEach((trackId) => cache.remove(musicKey(trackId)));
    },
    play,
    playMusic,
    stopMusic: () => playMusic(null),
    setVolumes({ musicVolume: music, effectsVolume: effects }) {
      Object.assign(volumes, { music, effects });
      if (current) applyMusic(current);
    },
  };
}
