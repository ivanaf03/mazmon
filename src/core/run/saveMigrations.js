import { addProgressStats, createPlayerStats } from '../stats/playerStats.js';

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

function addReadabilitySettings(settings) {
  return { ...settings, reducedEffects: false, largerText: false, highContrast: false };
}

export const MIGRATIONS = Object.freeze({
  collection: [addPlayerStats, keepStats, addWalletAndCapsule, addLevelStats],
  run: [
    addRunCounters,
    closeFiveFloorRun,
    addCoinCells,
    closeRunWithoutLevels,
    closeRunWithOldRooms,
    addReviveDrops,
  ],
  settings: [addReadabilitySettings],
  hints: [],
});
