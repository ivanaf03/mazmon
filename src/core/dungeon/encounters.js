import { pickOne, pickWeighted, shuffle } from '../random/pick.js';
import { nativeCandidates, sharesTypes } from './enemyPool.js';
import { averageRating } from './rating.js';
import { pickRhythms } from './rhythm.js';
import { mixRoles, splitIntoWaves } from './waves.js';

function createBag(roll) {
  let used = [];
  return (items) => {
    const unused = items.filter((item) => !used.includes(item));
    if (unused.length === 0) used = [];
    const item = pickOne(unused.length > 0 ? unused : items, roll);
    used = [...used, item];
    return item;
  };
}

function enemyCount(level, scale, { enemies }) {
  const wanted = (enemies.base + enemies.perLevel * level) * scale;
  return Math.min(enemies.maximum, Math.max(enemies.minimum, Math.round(wanted)));
}

function typeQuotas([mainType, ...kinTypes], count, { mainTypeShare }, roll) {
  const mainCount = Math.max(1, Math.round(count * mainTypeShare));
  const kin = shuffle(kinTypes, roll);
  return Array.from({ length: count }, (_, index) =>
    index < mainCount ? mainType : kin[(index - mainCount) % kin.length],
  );
}

function pickOfType(type, candidates, { weightPower }, roll) {
  const ofType = candidates.filter((pokemon) => pokemon.types.includes(type));
  const strength = (pokemon) => averageRating(pokemon) ** weightPower;
  return pickWeighted(ofType.length > 0 ? ofType : candidates, strength, roll);
}

function buildWaves(candidates, context, roll) {
  const { rules, level, scale, roleOf, types } = context;
  const count = enemyCount(level, scale, rules);
  const quotas = typeQuotas(types, count, rules, roll);
  const picked = quotas.map((type) => pickOfType(type, candidates, rules, roll));
  const waveCount = Math.ceil(count / rules.enemies.waveSize);
  const needsMix = level >= rules.mixRolesFromLevel;
  const enemies = needsMix ? mixRoles(picked, { candidates, quotas, roleOf, waveCount }) : picked;
  return splitIntoWaves(enemies, { roleOf, waveCount }).map((wave) =>
    wave.map((pokemon) => pokemon.id),
  );
}

function pickGuardian(candidates, { types, guardians }, roll) {
  const strongest = candidates.toSorted(
    (first, second) => averageRating(second) - averageRating(first),
  );
  const elite = strongest.slice(0, Math.ceil(strongest.length * guardians.strongestShare));
  const guardian = pickOne(elite, roll);
  const others = shuffle(
    candidates.filter((pokemon) => pokemon !== guardian),
    roll,
  );
  const escorts = types
    .map((type) => others.find((pokemon) => sharesTypes(pokemon, [type])))
    .filter(Boolean);
  return {
    pokemonId: guardian.id,
    escortIds: [...new Set(escorts.map(({ id }) => id))].slice(0, guardians.escortPool),
  };
}

export function generateEncounters(context, roll) {
  const { rooms, levelOf, pool, strength, templates, environments, rules, roleOf } = context;
  const { guardians, horde, isGuardian, isHorde, neighborsOf, progress } = context;
  const { early, late } = rules.livingTerrainChance;
  const livingTerrainChance = early + (late - early) * progress;
  const nextEnvironment = createBag(roll);
  const nextTemplate = createBag(roll);
  const cells = rooms.map((room) => room.cell);
  const rhythms = pickRhythms(cells, { rules, neighborsOf }, roll);
  return rooms.map((room) => {
    const { cell } = room;
    const level = levelOf(cell);
    const { id: environment, types } = nextEnvironment(environments);
    const template = nextTemplate(templates).id;
    const candidates = nativeCandidates(pool, { types, level, strength, stages: rules.stages });
    const isRestless = roll() < livingTerrainChance;
    const shared = { cell, template, environment, level };
    if (isGuardian(room)) {
      const guardian = pickGuardian(candidates, { types, guardians }, roll);
      return { ...shared, rhythm: null, waves: [], guardian, livingTerrain: false };
    }
    const isAmbush = isHorde(room);
    const rhythm = isAmbush ? null : rhythms.get(cell);
    const scale = isAmbush ? horde.scale : rules.rhythms[rhythm].scale;
    const waves = buildWaves(candidates, { rules, level, scale, roleOf, types }, roll);
    const livingTerrain = isRestless && !isAmbush;
    return { ...shared, rhythm, waves, guardian: null, livingTerrain };
  });
}

export function waveEnemyIds(encounter) {
  return encounter.waves.flat();
}

export function encounterPokemonIds({ waves, guardian }) {
  const guards = guardian ? [guardian.pokemonId, ...guardian.escortIds] : [];
  return [...waves.flat(), ...guards];
}
