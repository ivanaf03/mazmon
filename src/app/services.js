import { balance } from '../content/balance.js';
import { pokedex } from '../content/registry.js';
import { sounds } from '../content/sounds.js';
import { createRandom } from '../core/random/rng.js';
import { seedFromTime } from '../core/random/seed.js';
import { createCapsuleState } from '../core/meta/capsule.js';
import { createWallet } from '../core/meta/wallet.js';
import { createCollection, recruitedIds } from '../core/run/collection.js';
import { SAVE_KINDS } from '../core/run/saveFormat.js';
import { MUSIC_TRACKS, requiredSounds } from '../game/audio/soundEvents.js';
import { STORAGE_WARNING_KEY } from '../game/ui/storageWarning.js';
import { createAudio } from '../platform/audio.js';
import { createHeldKeys } from '../platform/input.js';
import { createSaves } from '../platform/saves.js';
import { browserBackend, createStorage } from '../platform/storage.js';

const AUDIO_CHANNEL = 'audio';
const NO_HINTS = Object.freeze({ seen: [] });

export function assertSoundsListed() {
  const shapes = [...new Set(pokedex.allAttacks().map((attack) => attack.shape))];
  const rarities = Object.keys(balance.recruit.rarityWeights);
  const missing = requiredSounds({ shapes, rarities }).filter((name) => !sounds.effects[name]);
  if (missing.length > 0) throw new Error(`sounds.js effects: missing ${missing.join(', ')}`);
  const missingTracks = Object.values(MUSIC_TRACKS).filter((trackId) => !sounds.music[trackId]);
  if (missingTracks.length > 0)
    throw new Error(`sounds.js music: missing ${missingTracks.join(', ')}`);
}

export function assertCapsuleEffectsListed() {
  const effects = balance.capsule.rarityEffects;
  const missing = Object.keys(balance.recruit.rarityWeights).filter((rarity) => !effects[rarity]);
  if (missing.length > 0)
    throw new Error(`balance.js capsule.rarityEffects: missing ${missing.join(', ')}`);
}

function loadCollection(saves) {
  const knownIds = new Set(pokedex.allPokemon().map((pokemon) => pokemon.id));
  const saved = saves.load(SAVE_KINDS.collection);
  const savedIds = saved ? recruitedIds(saved).filter((id) => knownIds.has(id)) : [];
  const ids = [...new Set([...balance.collection.starterIds, ...savedIds])];
  const fresh = { wallet: createWallet(), capsule: createCapsuleState(seedFromTime(Date.now())) };
  return createCollection(ids, saved ?? fresh);
}

function createSaveServices(game) {
  const storage = createStorage({
    backend: browserBackend(),
    onWarn: (error) => {
      console.warn('Local storage unavailable', error);
      game.registry.set(STORAGE_WARNING_KEY, true);
    },
  });
  return createSaves(storage, {
    onCorrupt: (kind) => console.warn(`Save "${kind}" was unreadable and was set aside`),
  });
}

export function registerServices(game) {
  const saves = createSaveServices(game);
  const settings = { ...balance.settings.defaults, ...saves.load(SAVE_KINDS.settings) };
  const audio = createAudio(game.sound, {
    manifest: sounds,
    rules: balance.audio,
    roll: createRandom(seedFromTime(Date.now())).channel(AUDIO_CHANNEL),
  });
  audio.setVolumes(settings);
  game.registry.set('saves', saves);
  game.registry.set('audio', audio);
  game.registry.set('heldKeys', createHeldKeys(window));
  game.registry.set('settings', settings);
  game.registry.set('collection', loadCollection(saves));
  game.registry.set('hints', saves.load(SAVE_KINDS.hints) ?? NO_HINTS);
}
