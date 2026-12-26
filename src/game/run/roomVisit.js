import { allyIdsOf, enemyIdsOf, roomOf } from '../../core/dungeon/floorPlan.js';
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
  return pokedex.getEnvironment(plan.environment);
}

function bossTuning(pokedex, { floor, pokemonId }) {
  const { boss, finalBoss } = pokedex.allFloors()[floor - 1];
  return finalBoss?.pokemonId === pokemonId ? finalBoss : boss;
}

function opponentOf({ pokedex, balance }, { pokemonId, floor, helpers, startInSecondPhase }) {
  const pokemon = pokedex.getPokemon(pokemonId);
  return {
    pokemon,
    data: pokedex.getBoss(pokemonId),
    tuning: bossTuning(pokedex, { floor, pokemonId }),
    startInSecondPhase,
    summons: summonPool(pokemon, helpers, balance.boss.summons.poolSize),
  };
}

function bossesOf(context, { plan, run, planned }) {
  if (planned.roomClass !== ROOM_CLASSES.boss || isCleared(run, planned.cell)) return [];
  const helpers = enemyIdsOf(plan).map((id) => context.pokedex.getPokemon(id));
  return plan.bosses.map((pokemonId) =>
    opponentOf(context, { pokemonId, floor: run.floor, helpers, startInSecondPhase: false }),
  );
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

function allEnemies(waves) {
  return waves.flat().map((entry) => entry.pokemon);
}

export function runVisit(context, { plan, run }) {
  const { pokedex, layout } = context;
  const planned = roomOf(plan, run.currentRoom);
  const situation = { plan, run, planned };
  const waves = wavesOf(pokedex, situation);
  return {
    bosses: bossesOf(context, situation),
    planned,
    room: templateOf(pokedex, planned),
    environment: environmentOf(pokedex, plan, planned),
    sides: sidesFromNeighbors(sideNames(layout), planned.doors),
    player: pokedex.getPokemon(leaderOf(run.team).pokemonId),
    waves,
    enemies: allEnemies(waves),
    damageCap: pokedex.allFloors()[run.floor - 1].damageCap,
    build: runRoomBuild(context, { seed: run.seed, floor: run.floor, cell: planned.cell }),
  };
}

function testBossesOf(context, { bossId, bossFloor, secondPhase }) {
  if (bossId === null) return [];
  const { pokedex } = context;
  const { types } = pokedex.getPokemon(bossId);
  const helpers = types.flatMap((type) => pokedex.pokemonOfType(type));
  return [
    opponentOf(context, {
      pokemonId: bossId,
      floor: bossFloor,
      helpers,
      startInSecondPhase: secondPhase,
    }),
  ];
}

export function testVisit(context, setup, roll) {
  const { pokedex, layout } = context;
  const enemy = pokedex.getPokemon(setup.enemyId);
  const bosses = testBossesOf(context, setup);
  const [boss = null] = bosses;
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
    bosses,
    player: pokedex.getPokemon(setup.playerId),
    waves,
    enemies: allEnemies(waves),
    damageCap: NO_DAMAGE_CAP,
    build: testRoomBuild(context, Math.floor(roll() * SEED_RANGE)),
  };
}

export function floorPokemon(pokedex, { plan, run }) {
  const teamIds = run.team.members.map((member) => member.pokemonId);
  const ids = new Set([...teamIds, ...enemyIdsOf(plan), ...allyIdsOf(plan), ...plan.bosses]);
  return [...ids].map((id) => pokedex.getPokemon(id));
}

export function floorTracks(pokedex, plan, bossTrack) {
  const tracks = plan.rooms.map((planned) => environmentOf(pokedex, plan, planned).music);
  return [...new Set([...tracks, bossTrack])];
}

export function roomTrack(visit, bossTrack) {
  return visit.bosses.length > 0 ? bossTrack : visit.environment.music;
}

export function roomNameOf(planned, { typeChart, text }) {
  const { encounter, roomClass } = planned;
  if (!encounter) return text.roomClasses[roomClass];
  return encounter.type ? typeChart[encounter.type].name : text.mixed;
}
