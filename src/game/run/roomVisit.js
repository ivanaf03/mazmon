import { allyIdsOf, bossIdOf, enemyIdsOf, roomOf } from '../../core/dungeon/floorPlan.js';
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

function environmentOf(pokedex, plan, encounter) {
  if (!encounter) return pokedex.getEnvironment(plan.environment);
  const [firstEnemy] = encounter.enemies;
  const type = encounter.type ?? pokedex.getPokemon(firstEnemy).types[0];
  return pokedex.environmentForType(type);
}

function bossOf(pokedex, { plan, run, planned }) {
  if (planned.roomClass !== ROOM_CLASSES.boss || isCleared(run, planned.cell)) return null;
  return {
    pokemon: pokedex.getPokemon(bossIdOf(plan)),
    data: pokedex.getBoss(bossIdOf(plan)),
    floor: run.floor,
  };
}

export function runVisit(context, { plan, run }) {
  const { pokedex, layout } = context;
  const planned = roomOf(plan, run.currentRoom);
  const { encounter } = planned;
  const enemyIds = encounter && !isCleared(run, planned.cell) ? encounter.enemies : [];
  return {
    boss: bossOf(pokedex, { plan, run, planned }),
    planned,
    room: templateOf(pokedex, planned),
    environment: environmentOf(pokedex, plan, encounter),
    sides: sidesFromNeighbors(sideNames(layout), planned.doors),
    player: pokedex.getPokemon(leaderOf(run.team).pokemonId),
    enemies: enemyIds.map((id) => pokedex.getPokemon(id)),
    build: runRoomBuild(context, { seed: run.seed, floor: run.floor, cell: planned.cell }),
  };
}

function testBossOf(pokedex, setup) {
  if (setup.bossId === null) return null;
  return {
    pokemon: pokedex.getPokemon(setup.bossId),
    data: pokedex.getBoss(setup.bossId),
    floor: setup.bossFloor,
    startInSecondPhase: setup.secondPhase,
  };
}

export function testVisit(context, setup, roll) {
  const { pokedex, layout } = context;
  const enemy = pokedex.getPokemon(setup.enemyId);
  const boss = testBossOf(pokedex, setup);
  const [bossRoom] = pokedex.roomsOfClass(ROOM_CLASSES.boss);
  const placeSetup = boss ? { ...setup, enemyId: boss.pokemon.id, roomId: bossRoom.id } : setup;
  return {
    ...choosePlace({ pokedex, layout, setup: placeSetup }, roll),
    planned: null,
    boss,
    player: pokedex.getPokemon(setup.playerId),
    enemies: boss ? [] : Array.from({ length: setup.enemyCount }, () => enemy),
    build: testRoomBuild(context, Math.floor(roll() * SEED_RANGE)),
  };
}

export function floorPokemon(pokedex, { plan, run }) {
  const teamIds = run.team.members.map((member) => member.pokemonId);
  const ids = new Set([...teamIds, ...enemyIdsOf(plan), ...allyIdsOf(plan), bossIdOf(plan)]);
  return [...ids].map((id) => pokedex.getPokemon(id));
}

export function floorTracks(pokedex, plan, bossTrack) {
  const tracks = plan.rooms.map((planned) => environmentOf(pokedex, plan, planned.encounter).music);
  return [...new Set([...tracks, bossTrack])];
}

export function roomTrack(visit, bossTrack) {
  return visit.boss ? bossTrack : visit.environment.music;
}

export function roomNameOf(planned, { typeChart, text }) {
  const { encounter, roomClass } = planned;
  if (!encounter) return text.roomClasses[roomClass];
  return encounter.type ? typeChart[encounter.type].name : text.mixed;
}
