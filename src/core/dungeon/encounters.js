import { pickOne, pickWeighted, shuffle } from '../random/pick.js';
import { nativeCandidates, sharesTypes } from './enemyPool.js';
import { createPlacePicker } from './places.js';
import { averageRating } from './rating.js';
import { pickRhythms } from './rhythm.js';
import { mixRoles, splitIntoWaves } from './waves.js';

function enemyCount(level, scale, { enemies }) {
  const wanted = (enemies.base + enemies.perLevel * level) * scale;
  return Math.min(enemies.maximum, Math.max(enemies.minimum, Math.round(wanted)));
}

function typeQuotas([mainType, ...kinTypes], count, { mainTypeShare }, roll) {
  const mainCount = Math.max(1, Math.round(count * mainTypeShare));
  const kin = shuffle(kinTypes.length > 0 ? kinTypes : [mainType], roll);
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
  const escortIds = [...new Set([...escorts, ...others].map(({ id }) => id))];
  return { pokemonId: guardian.id, escortIds: escortIds.slice(0, guardians.escortPool) };
}

export function generateEncounters(context, roll) {
  const { rooms, levelOf, pool, strength, places, rules, roleOf } = context;
  const { allyTypesOf, guardians, horde, isGuardian, isHorde, neighborsOf, progress } = context;
  const { early, late } = rules.livingTerrainChance;
  const livingTerrainChance = early + (late - early) * progress;
  const picker = createPlacePicker(places, roll);
  const cells = rooms.map((room) => room.cell);
  const rhythms = pickRhythms(cells, { rules, neighborsOf }, roll);
  return rooms.map((room) => {
    const { cell } = room;
    const level = levelOf(cell);
    const nativesOf = ({ types }) =>
      nativeCandidates(pool, { types, level, strength, stages: rules.stages });
    const allyTypes = allyTypesOf(cell);
    const place = allyTypes
      ? picker.homeOf(allyTypes)
      : picker.next((option) => nativesOf(option).length >= rules.minimumNatives);
    const { environment, types, template } = place;
    const candidates = nativesOf(place);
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
