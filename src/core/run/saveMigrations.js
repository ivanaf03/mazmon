import { DEFAULT_KEYS } from '../controls/keyBindings.js';
import { REWARD_KINDS } from '../dungeon/rewards.js';
import { addProgressStats, createPlayerStats } from '../stats/playerStats.js';

const OLD_REVIVE_ID = 'revive';
const NO_PROGRESS = Object.freeze({ highestLevel: 0, evolutions: 0, stones: 0 });

function addPlayerStats(collection) {
  return { ...collection, stats: createPlayerStats() };
}

function keepStats(collection) {
  return collection;
}

function seedFromCollection(collection) {
  const ids = Object.keys(collection.recruited).map(Number);
  const total = ids.reduce((sum, id) => sum + id, collection.stats.playTimeMs);
  return Math.floor(total) >>> 0;
}

function addWalletAndCapsule(collection) {
  return {
    ...collection,
    wallet: { earned: 0, spent: 0 },
    capsule: { seed: seedFromCollection(collection), pulls: 0, obtained: [] },
  };
}

function addLevelStats(collection) {
  return { ...collection, stats: addProgressStats(collection.stats) };
}

function addBestWin(collection) {
  return { ...collection, stats: { ...collection.stats, bestWin: null } };
}

function withNoChampions({ stats, ...record }) {
  return { ...record, stats: { ...stats, champions: 0 } };
}

function addRunChampions(saved) {
  if (saved.legacyRun) return { legacyRun: withNoChampions(saved.legacyRun) };
  return { ...saved, run: withNoChampions(saved.run) };
}

function addRunCounters(saved) {
  const { run } = saved;
  return {
    ...saved,
    run: {
      ...run,
      roster: run.team.members.map((member) => member.pokemonId),
      stats: { ...run.stats, bosses: 0, damageDealt: 0, damageTaken: 0 },
    },
  };
}

function closeFiveFloorRun(saved) {
  const { run } = saved;
  return { legacyRun: run };
}

function addCoinCells(saved) {
  if (saved.legacyRun) return saved;
  return { ...saved, run: { ...saved.run, coinCells: [] } };
}

function closeRunWithoutLevels(saved) {
  const run = saved.legacyRun ?? saved.run;
  return { legacyRun: { ...run, evolved: [], stats: { ...run.stats, ...NO_PROGRESS } } };
}

function closeRunWithOldRooms(saved) {
  return { legacyRun: saved.legacyRun ?? saved.run };
}

function addReviveDrops(saved) {
  if (saved.legacyRun) return saved;
  return { ...saved, run: { ...saved.run, reviveDrops: [] } };
}

function mergeDrops({ stoneDrops, reviveDrops }) {
  const drops = Object.entries(stoneDrops).map(([cell, id]) => [
    cell,
    [{ kind: REWARD_KINDS.stone, id }],
  ]);
  const merged = Object.fromEntries(drops);
  for (const cell of reviveDrops)
    merged[cell] = [...(merged[cell] ?? []), { kind: REWARD_KINDS.revive, id: OLD_REVIVE_ID }];
  return merged;
}

function addHeldItems(saved) {
  if (saved.legacyRun) return saved;
  const { stoneDrops, reviveDrops, ...run } = saved.run;
  const members = run.team.members.map((member) => ({ ...member, heldItem: null }));
  return {
    ...saved,
    run: {
      ...run,
      team: { ...run.team, members },
      drops: mergeDrops({ stoneDrops, reviveDrops }),
      alliesDecided: [...new Set([...run.alliesDecided, ...run.cleared])],
    },
  };
}

function addReadabilitySettings(settings) {
  return { ...settings, reducedEffects: false, largerText: false, highContrast: false };
}

function addCursorSetting(settings) {
  return { ...settings, cursor: 'hand' };
}

function addKeySettings(settings) {
  return { ...settings, keys: DEFAULT_KEYS };
}

export const MIGRATIONS = Object.freeze({
  collection: [
    addPlayerStats,
    keepStats,
    addWalletAndCapsule,
    addLevelStats,
    addBestWin,
    withNoChampions,
  ],
  run: [
    addRunCounters,
    closeFiveFloorRun,
    addCoinCells,
    closeRunWithoutLevels,
    closeRunWithOldRooms,
    addReviveDrops,
    addHeldItems,
    closeRunWithOldRooms,
    closeRunWithOldRooms,
    closeRunWithOldRooms,
    addRunChampions,
    closeRunWithOldRooms,
  ],
  settings: [addReadabilitySettings, addCursorSetting, addKeySettings],
  hints: [],
});
