import { allyIdsOf, enemyIdsOf, roomOf } from '../../core/dungeon/floorPlan.js';
import { summonPool } from '../../core/combat/boss/summons.js';
import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { sidesFromNeighbors } from '../../core/rooms/doors.js';
import { isCleared } from '../../core/run/runState.js';
import { leaderOf } from '../../core/run/team.js';
import { choosePlace, sideNames } from '../rooms/place.js';
import { runRoomBuild, testRoomBuild } from '../rooms/roomBuild.js';

const SEED_RANGE = 2 ** 32;

function templateOf(pokedex, planned) {
  if (planned.encounter) return pokedex.getRoom(planned.encounter.template);
  return pokedex.roomsOfClass(planned.roomClass)[0];
}

function firstEnemyType(pokedex, encounter) {
  if (encounter.type) return encounter.type;
  const [[first]] = encounter.waves;
  return pokedex.getPokemon(first).types[0];
}

function environmentOf(pokedex, plan, planned) {
  if (planned.encounter)
    return pokedex.environmentForType(firstEnemyType(pokedex, planned.encounter));
  return pokedex.getEnvironment(plan.environment);
}

function opponentOf({ pokedex, balance }, { pokemonId, floor, helpers, startInSecondPhase }) {
  const pokemon = pokedex.getPokemon(pokemonId);
  const { boss, finalBoss, levels } = pokedex.allFloors()[floor - 1];
  return {
    pokemon,
    data: pokedex.getBoss(pokemonId),
    level: levels.boss,
    tuning: finalBoss?.pokemonId === pokemonId ? finalBoss : boss,
    startInSecondPhase,
    helperLevel: levels.first,
    helpers: summonPool(pokemon, helpers, balance.boss.summons.poolSize),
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
  return planned.encounter.waves.map((wave) => wave.map(pokedex.getPokemon));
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
    playerLevel: leaderOf(run.team).level,
    level: planned.level,
    waves,
    enemies: waves.flat(),
    build: runRoomBuild(context, { seed: run.seed, floor: run.floor, cell: planned.cell }),
  };
}

function testBossesOf(context, { bossId, partnerId, bossFloor, secondPhase }) {
  const { pokedex } = context;
  const bossIds = [...new Set([bossId, partnerId])].filter((id) => id !== null);
  return bossIds.map((pokemonId) =>
    opponentOf(context, {
      pokemonId,
      floor: bossFloor,
      helpers: pokedex.getPokemon(pokemonId).types.flatMap(pokedex.pokemonOfType),
      startInSecondPhase: secondPhase,
    }),
  );
}

export function testVisit(context, setup, roll) {
  const { pokedex, layout } = context;
  const enemy = pokedex.getPokemon(setup.enemyId);
  const bosses = testBossesOf(context, setup);
  const [boss = null] = bosses;
  const [bossRoom] = pokedex.roomsOfClass(ROOM_CLASSES.boss);
  const placeSetup = boss ? { ...setup, enemyId: boss.pokemon.id, roomId: bossRoom.id } : setup;
  const wave = Array.from({ length: setup.enemyCount }, () => enemy);
  const waves = boss ? [] : [wave];
  return {
    ...choosePlace({ pokedex, layout, setup: placeSetup }, roll),
    planned: null,
    bosses,
    player: pokedex.getPokemon(setup.playerId),
    playerLevel: setup.playerLevel,
    level: setup.enemyLevel,
    waves,
    enemies: waves.flat(),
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
