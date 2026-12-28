export const RUN_RESULTS = Object.freeze({
  victory: 'victory',
  defeat: 'defeat',
  abandoned: 'abandoned',
});

export const HISTORY_LIMIT = 20;

const NO_PROGRESS = Object.freeze({
  highestLevel: 0,
  evolutions: 0,
  stones: 0,
  creatureEvolutions: {},
});

export function addProgressStats(stats) {
  return { ...NO_PROGRESS, ...stats };
}

export function createPlayerStats() {
  return addProgressStats({
    runs: 0,
    wins: 0,
    abandoned: 0,
    bestFloor: 0,
    bestTimeMs: null,
    bestWin: null,
    playTimeMs: 0,
    defeated: 0,
    recruited: 0,
    bosses: 0,
    champions: 0,
    damageDealt: 0,
    damageTaken: 0,
    creatureUses: {},
    typeUses: {},
    history: [],
  });
}

function countEach(uses, keys) {
  return keys.reduce((counted, key) => ({ ...counted, [key]: (counted[key] ?? 0) + 1 }), uses);
}

function countOnce(uses, keys) {
  return countEach(uses, [...new Set(keys)]);
}

function fastestWin(stats, summary) {
  if (summary.result !== RUN_RESULTS.victory) return stats.bestTimeMs;
  if (stats.bestTimeMs === null) return summary.elapsedMs;
  return Math.min(stats.bestTimeMs, summary.elapsedMs);
}

function fastestRankedWin({ bestWin }, summary) {
  if (summary.result !== RUN_RESULTS.victory || !summary.isRanked) return bestWin;
  if (bestWin && bestWin.elapsedMs <= summary.elapsedMs) return bestWin;
  return { elapsedMs: summary.elapsedMs, starterId: summary.roster[0].pokemonId };
}

function historyEntry(summary) {
  return {
    result: summary.result,
    floor: summary.floor,
    elapsedMs: summary.elapsedMs,
    defeated: summary.counts.defeated,
    recruited: summary.counts.recruited,
    starterId: summary.roster[0]?.pokemonId ?? null,
    seed: summary.seed,
    endedAt: summary.endedAt,
  };
}

export function summarizeRun(run, result, { typesOf, isRanked, endedAt }) {
  return {
    result,
    isRanked,
    seed: run.seed,
    floor: run.floor,
    elapsedMs: run.elapsedMs,
    endedAt,
    counts: run.stats,
    evolved: run.evolved,
    roster: run.roster.map((pokemonId) => ({ pokemonId, types: typesOf(pokemonId) })),
  };
}

export function recordRun(stats, summary) {
  const { counts, roster } = summary;
  return {
    runs: stats.runs + 1,
    wins: stats.wins + Number(summary.result === RUN_RESULTS.victory),
    abandoned: stats.abandoned + Number(summary.result === RUN_RESULTS.abandoned),
    bestFloor: Math.max(stats.bestFloor, summary.floor),
    bestTimeMs: fastestWin(stats, summary),
    bestWin: fastestRankedWin(stats, summary),
    playTimeMs: stats.playTimeMs + summary.elapsedMs,
    defeated: stats.defeated + counts.defeated,
    recruited: stats.recruited + counts.recruited,
    bosses: stats.bosses + counts.bosses,
    champions: stats.champions + counts.champions,
    damageDealt: stats.damageDealt + counts.damageDealt,
    damageTaken: stats.damageTaken + counts.damageTaken,
    creatureUses: countOnce(
      stats.creatureUses,
      roster.map((member) => String(member.pokemonId)),
    ),
    typeUses: countOnce(
      stats.typeUses,
      roster.flatMap((member) => member.types),
    ),
    highestLevel: Math.max(stats.highestLevel, counts.highestLevel),
    evolutions: stats.evolutions + counts.evolutions,
    stones: stats.stones + counts.stones,
    creatureEvolutions: countEach(stats.creatureEvolutions, summary.evolved.map(String)),
    history: [historyEntry(summary), ...stats.history].slice(0, HISTORY_LIMIT),
  };
}

export function hasPlayed(stats) {
  return stats.runs > 0;
}

export function winRate(stats) {
  return stats.runs === 0 ? 0 : stats.wins / stats.runs;
}

export function topUses(uses, limit) {
  return Object.entries(uses)
    .map(([key, count]) => ({ key, count }))
    .sort((first, second) => second.count - first.count || first.key.localeCompare(second.key))
    .slice(0, limit);
}
