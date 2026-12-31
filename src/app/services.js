import { balance } from '../content/balance.js';
import { pokedex } from '../content/registry.js';
import { sounds } from '../content/sounds.js';
import { DEFAULT_KEYS } from '../core/controls/keyBindings.js';
import { createRandom } from '../core/random/rng.js';
import { seedFromTime } from '../core/random/seed.js';
import { createCapsuleState } from '../core/meta/capsule.js';
import { createWallet } from '../core/meta/wallet.js';
import { createCollection, recruitedIds } from '../core/run/collection.js';
import { SAVE_KINDS } from '../core/run/saveFormat.js';
import { BOSS_TRACKS, MUSIC_TRACKS, requiredSounds } from '../game/audio/soundEvents.js';
import { OFFLINE_KEY } from '../game/menu/offlineBadge.js';
import { STORAGE_WARNING_KEY } from '../game/ui/storageWarning.js';
import { ACCOUNT_STATE_KEY } from '../game/account/accountState.js';
import { createAccount, createDisabledAccount } from '../platform/account.js';
import { createAccountLink } from '../platform/accountLink.js';
import { createAudio } from '../platform/audio.js';
import { createCloud } from '../platform/cloud.js';
import { createHeldKeys } from '../platform/input.js';
import { applyKeys } from '../platform/keyBindings.js';
import { OFFLINE_STATUS, startOffline } from '../platform/offline.js';
import { createProgressKeeper, isProgress } from '../platform/progressKeeper.js';
import { createRanking } from '../platform/ranking.js';
import { createSaves, watchSaves } from '../platform/saves.js';
import {
  browserBackend,
  createGuestStorage,
  createStorage,
  tabBackend,
} from '../platform/storage.js';
import { createSync } from '../platform/sync.js';
import { startTouchMode } from '../platform/touchMode.js';
import { createTouchSticks } from '../platform/touchSticks.js';

const AUDIO_CHANNEL = 'audio';
const IS_OFFLINE_EDITION = import.meta.env.VITE_OFFLINE === 'true';
const NO_HINTS = Object.freeze({ seen: [] });

export function assertSoundsListed() {
  const shapes = [...new Set(pokedex.allAttacks().map((attack) => attack.shape))];
  const rarities = Object.keys(balance.recruit.rarityWeights);
  const missing = requiredSounds({ shapes, rarities }).filter((name) => !sounds.effects[name]);
  if (missing.length > 0) throw new Error(`sounds.js effects: missing ${missing.join(', ')}`);
  const tracks = [...Object.values(MUSIC_TRACKS), ...BOSS_TRACKS];
  const missingTracks = tracks.filter((trackId) => !sounds.music[trackId]);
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

function createStorages(game) {
  const onWarn = (error) => {
    console.warn('Browser storage unavailable', error);
    game.registry.set(STORAGE_WARNING_KEY, true);
  };
  return {
    device: createStorage({ backend: browserBackend(), onWarn }),
    tab: createStorage({ backend: tabBackend(), onWarn }),
  };
}

function createCollectionAccess(game, saves) {
  return {
    get: () => game.registry.get('collection'),
    set(collection) {
      game.registry.set('collection', collection);
      saves.save(SAVE_KINDS.collection, collection);
    },
  };
}

function createCloudServices(game, { cloud, saves, storages, link }) {
  const collection = createCollectionAccess(game, saves);
  const bestWin = () => collection.get().stats.bestWin;
  const ranking = createRanking({ cloud, link, bestWin });
  const account = createAccount({
    cloud,
    link,
    ranking,
    sync: createSync({ cloud, saves, collection, link }),
    keeper: createProgressKeeper({ ...storages, saves, collection, link }),
    delays: balance.cloud,
    onChange: (state) => game.registry.set(ACCOUNT_STATE_KEY, state),
  });
  return { account, ranking };
}

function createProgressServices(game) {
  const cloud = IS_OFFLINE_EDITION
    ? null
    : createCloud({
        url: import.meta.env.VITE_SUPABASE_URL,
        publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      });
  const storages = createStorages(game);
  const link = createAccountLink(storages.device);
  const guestStorage = createGuestStorage(storages);
  const isGuest = () => cloud !== null && link.current() === null;
  const storageOf = (kind) => (isProgress(kind) && isGuest() ? guestStorage : storages.device);
  const saves = createSaves(storageOf, {
    onCorrupt: (kind) => console.warn(`Save "${kind}" was unreadable and was set aside`),
  });
  const { account, ranking } = cloud
    ? createCloudServices(game, { cloud, saves, storages, link })
    : { account: createDisabledAccount(), ranking: null };
  return { account, ranking, saves: watchSaves(saves, account.noteSaved) };
}

function keepOfflineCopy(game) {
  game.registry.set(OFFLINE_KEY, { status: OFFLINE_STATUS.downloading });
  startOffline((state) => game.registry.set(OFFLINE_KEY, state));
}

export function registerServices(game) {
  const { account, ranking, saves } = createProgressServices(game);
  const settings = {
    ...balance.settings.defaults,
    keys: DEFAULT_KEYS,
    ...saves.load(SAVE_KINDS.settings),
  };
  applyKeys(settings.keys);
  const audio = createAudio(game.sound, {
    manifest: sounds,
    rules: balance.audio,
    roll: createRandom(seedFromTime(Date.now())).channel(AUDIO_CHANNEL),
  });
  audio.setVolumes(settings);
  game.registry.set('saves', saves);
  game.registry.set('audio', audio);
  startTouchMode(window);
  game.registry.set('heldKeys', createHeldKeys(window));
  game.registry.set('touchSticks', createTouchSticks(balance.touch));
  game.registry.set('settings', settings);
  game.registry.set('collection', loadCollection(saves));
  game.registry.set('hints', saves.load(SAVE_KINDS.hints) ?? NO_HINTS);
  game.registry.set('account', account);
  game.registry.set('ranking', ranking);
  game.registry.set(ACCOUNT_STATE_KEY, account.state());
  account.start();
  if (IS_OFFLINE_EDITION) keepOfflineCopy(game);
}
