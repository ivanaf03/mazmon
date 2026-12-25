import { allyIdsOf, bossIdOf, enemyIdsOf, roomOf } from '../../core/dungeon/floorPlan.js';
import { summonPool } from '../../core/combat/boss/summons.js';
import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { sidesFromNeighbors } from '../../core/rooms/doors.js';
import { isCleared } from '../../core/run/runState.js';
import { leaderOf } from '../../core/run/team.js';
import { choosePlace, sideNames } from '../rooms/place.js';
import { runRoomBuild, testRoomBuild } from '../rooms/roomBuild.js';

const SEED_RANGE = 2 ** 32;
const NO_DAMAGE_CAP = 100;
const UNSCALED = 1;

function templateOf(pokedex, planned) {
  if (planned.encounter) return pokedex.getRoom(planned.encounter.template);
  return pokedex.roomsOfClass(planned.roomClass)[0];
}

function firstEnemyType(pokedex, encounter) {
  if (encounter.type) return encounter.type;
  const [[first]] = encounter.waves;
  return pokedex.getPokemon(first.pokemonId).types[0];
}

function environmentOf(pokedex, plan, planned) {
  if (planned.encounter)
    return pokedex.environmentForType(firstEnemyType(pokedex, planned.encounter));
  if (planned.roomClass === ROOM_CLASSES.guardian && plan.guardian) {
    return pokedex.environmentForType(plan.guardian.type);
  }
  return pokedex.getEnvironment(plan.environment);
}

function bossTuning(pokedex, floor) {
  const level = pokedex.allFloors().find((candidate) => candidate.id === floor);
  return level?.boss ?? { healthMultiplier: UNSCALED, waitMultiplier: UNSCALED };
}

function bossOf({ pokedex, balance }, { plan, run, planned }) {
  if (planned.roomClass !== ROOM_CLASSES.boss || isCleared(run, planned.cell)) return null;
  const pokemon = pokedex.getPokemon(bossIdOf(plan));
  const floorEnemies = enemyIdsOf(plan).map((id) => pokedex.getPokemon(id));
  return {
    pokemon,
    data: pokedex.getBoss(pokemon.id),
    floor: run.floor,
    tuning: bossTuning(pokedex, run.floor),
    summons: summonPool(pokemon, floorEnemies, balance.boss.summons.poolSize),
  };
}

function guardianOf(pokedex, { plan, run, planned }) {
  if (planned.roomClass !== ROOM_CLASSES.guardian || isCleared(run, planned.cell)) return null;
  return {
    pokemon: pokedex.getPokemon(plan.guardian.pokemonId),
    helpers: plan.guardian.helpers.map((id) => pokedex.getPokemon(id)),
  };
}

function wavesOf(pokedex, { run, planned }) {
  if (!planned.encounter || isCleared(run, planned.cell)) return [];
  return planned.encounter.waves.map((wave) =>
    wave.map(({ pokemonId, healthMultiplier }) => ({
      pokemon: pokedex.getPokemon(pokemonId),
      healthMultiplier,
    })),
  );
}

function allEnemies(waves, guardian) {
  const fromWaves = waves.flat().map((entry) => entry.pokemon);
  return guardian ? [...fromWaves, guardian.pokemon, ...guardian.helpers] : fromWaves;
}

export function runVisit(context, { plan, run }) {
  const { pokedex, layout } = context;
  const planned = roomOf(plan, run.currentRoom);
  const situation = { plan, run, planned };
  const waves = wavesOf(pokedex, situation);
  const guardian = guardianOf(pokedex, situation);
  return {
    boss: bossOf(context, situation),
    guardian,
    planned,
    room: templateOf(pokedex, planned),
    environment: environmentOf(pokedex, plan, planned),
    sides: sidesFromNeighbors(sideNames(layout), planned.doors),
    player: pokedex.getPokemon(leaderOf(run.team).pokemonId),
    waves,
    enemies: allEnemies(waves, guardian),
    damageCap: pokedex.allFloors()[run.floor - 1].damageCap,
    build: runRoomBuild(context, { seed: run.seed, floor: run.floor, cell: planned.cell }),
  };
}

function testBossOf({ pokedex, balance }, setup) {
  if (setup.bossId === null) return null;
  const pokemon = pokedex.getPokemon(setup.bossId);
  const kin = pokemon.types.flatMap((type) => pokedex.pokemonOfType(type));
  return {
    pokemon,
    data: pokedex.getBoss(pokemon.id),
    floor: setup.bossFloor,
    tuning: bossTuning(pokedex, setup.bossFloor),
    startInSecondPhase: setup.secondPhase,
    summons: summonPool(pokemon, kin, balance.boss.summons.poolSize),
  };
}

export function testVisit(context, setup, roll) {
  const { pokedex, layout } = context;
  const enemy = pokedex.getPokemon(setup.enemyId);
  const boss = testBossOf(context, setup);
  const [bossRoom] = pokedex.roomsOfClass(ROOM_CLASSES.boss);
  const placeSetup = boss ? { ...setup, enemyId: boss.pokemon.id, roomId: bossRoom.id } : setup;
  const wave = Array.from({ length: setup.enemyCount }, () => ({
    pokemon: enemy,
    healthMultiplier: UNSCALED,
  }));
  const waves = boss ? [] : [wave];
  return {
    ...choosePlace({ pokedex, layout, setup: placeSetup }, roll),
    planned: null,
    boss,
    guardian: null,
    player: pokedex.getPokemon(setup.playerId),
    waves,
    enemies: allEnemies(waves, null),
    damageCap: NO_DAMAGE_CAP,
    build: testRoomBuild(context, Math.floor(roll() * SEED_RANGE)),
  };
}

export function floorPokemon(pokedex, { plan, run }) {
  const teamIds = run.team.members.map((member) => member.pokemonId);
  const bossIds = plan.boss === null ? [] : [bossIdOf(plan)];
  const ids = new Set([...teamIds, ...enemyIdsOf(plan), ...allyIdsOf(plan), ...bossIds]);
  return [...ids].map((id) => pokedex.getPokemon(id));
}

export function floorTracks(pokedex, plan, bossTrack) {
  const tracks = plan.rooms.map((planned) => environmentOf(pokedex, plan, planned).music);
  return [...new Set([...tracks, bossTrack])];
}

export function roomTrack(visit, bossTrack) {
  return visit.boss || visit.guardian ? bossTrack : visit.environment.music;
}

export function roomNameOf(planned, { typeChart, text }) {
  const { encounter, roomClass } = planned;
  if (!encounter) return text.roomClasses[roomClass];
  return encounter.type ? typeChart[encounter.type].name : text.mixed;
}
