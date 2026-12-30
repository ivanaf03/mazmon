import { allyIdsOf, enemyIdsOf, roomOf } from '../../core/dungeon/floorPlan.js';
import { summonPool } from '../../core/combat/boss/summons.js';
import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { sidesFromNeighbors } from '../../core/rooms/doors.js';
import { hostIdsOf } from '../../core/run/hosts.js';
import { doorsOf, isCleared } from '../../core/run/runState.js';
import { leaderOf } from '../../core/run/team.js';
import { choosePlace, sideNames } from '../rooms/place.js';
import { runRoomBuild, testRoomBuild } from '../rooms/roomBuild.js';

const SEED_RANGE = 2 ** 32;
const PEACEFUL_CLASSES = [
  ROOM_CLASSES.stone,
  ROOM_CLASSES.ally,
  ROOM_CLASSES.treasure,
  ROOM_CLASSES.trade,
  ROOM_CLASSES.altar,
  ROOM_CLASSES.secret,
  ROOM_CLASSES.lookout,
  ROOM_CLASSES.legend,
  ROOM_CLASSES.garden,
];
const CLASS_ENVIRONMENTS = {
  [ROOM_CLASSES.garden]: 'garden',
  [ROOM_CLASSES.champion]: 'champion',
  [ROOM_CLASSES.nest]: 'nest',
};
const CHALLENGE_CLASSES = [ROOM_CLASSES.dojo, ROOM_CLASSES.champion];
const REST_LIKE_CLASSES = [...PEACEFUL_CLASSES, ...CHALLENGE_CLASSES, ROOM_CLASSES.nest];

function templateOf(pokedex, { encounter, roomClass }) {
  if (encounter) return pokedex.getRoom(encounter.template);
  const templateClass = REST_LIKE_CLASSES.includes(roomClass) ? ROOM_CLASSES.rest : roomClass;
  return pokedex.roomsOfClass(templateClass)[0];
}

function environmentIdOf(pokedex, { encounter, roomClass, ally }) {
  if (roomClass === ROOM_CLASSES.legend) return pokedex.getLegend(ally).environment;
  return encounter?.environment ?? CLASS_ENVIRONMENTS[roomClass];
}

function environmentOf(pokedex, plan, planned) {
  const own = environmentIdOf(pokedex, planned);
  return pokedex.getEnvironment(own ?? plan.environment);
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

function guardianOf(pokedex, { run, planned }) {
  const guardian = planned.encounter?.guardian;
  if (!guardian || isCleared(run, planned.cell)) return null;
  return {
    pokemon: pokedex.getPokemon(guardian.pokemonId),
    escorts: guardian.escortIds.map(pokedex.getPokemon),
  };
}

export function isPeaceful({ bosses, enemies, guardian, ambush, awaitsChallenge }) {
  const isEmpty = [bosses, enemies, ambush].every((foes) => foes.length === 0);
  return isEmpty && guardian === null && !awaitsChallenge;
}

function hostsOf({ pokedex, balance }, { run, planned }) {
  const { seed, floor } = run;
  return hostIdsOf({ seed, floor, ...planned }, balance.specialRooms).map(pokedex.getPokemon);
}

function nestWaves({ rounds }, { run, planned }, [dweller]) {
  if (isCleared(run, planned.cell)) return [];
  return rounds.map((count) => Array.from({ length: count }, () => dweller));
}

function ambushOf({ balance }, situation, { plannedWaves, hosts }) {
  const { roomClass } = situation.planned;
  if (roomClass === ROOM_CLASSES.horde) return plannedWaves;
  if (roomClass !== ROOM_CLASSES.nest) return [];
  return nestWaves(balance.specialRooms.nest, situation, hosts);
}

export function runVisit(context, { plan, run }) {
  const { pokedex, layout } = context;
  const planned = roomOf(plan, run.currentRoom);
  const situation = { plan, run, planned };
  const plannedWaves = wavesOf(pokedex, situation);
  const waves = planned.roomClass === ROOM_CLASSES.horde ? [] : plannedWaves;
  const hosts = hostsOf(context, situation);
  return {
    bosses: bossesOf(context, situation),
    guardian: guardianOf(pokedex, situation),
    livingTerrain: Boolean(planned.encounter?.livingTerrain) && waves.length > 0,
    planned,
    room: templateOf(pokedex, planned),
    environment: environmentOf(pokedex, plan, planned),
    sides: sidesFromNeighbors(sideNames(layout), doorsOf(run, planned)),
    player: pokedex.getPokemon(leaderOf(run.team).pokemonId),
    playerLevel: leaderOf(run.team).level,
    level: planned.level,
    waves,
    ambush: ambushOf(context, situation, { plannedWaves, hosts }),
    awaitsChallenge: CHALLENGE_CLASSES.includes(planned.roomClass) && !isCleared(run, planned.cell),
    hosts,
    host: hosts[0] ?? null,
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
  const guardian = setup.guardian && !boss ? { pokemon: enemy, escorts: [enemy] } : null;
  const waves = boss || guardian ? [] : [wave];
  return {
    ...choosePlace({ pokedex, layout, setup: placeSetup }, roll),
    planned: null,
    bosses,
    guardian,
    livingTerrain: setup.livingTerrain && !guardian && !boss,
    player: pokedex.getPokemon(setup.playerId),
    playerLevel: setup.playerLevel,
    level: setup.enemyLevel,
    waves,
    ambush: [],
    awaitsChallenge: false,
    hosts: [],
    host: null,
    enemies: waves.flat(),
    build: testRoomBuild(context, Math.floor(roll() * SEED_RANGE)),
  };
}

function hostIds({ seed, floor, rooms }, rules) {
  return rooms.flatMap((room) => hostIdsOf({ seed, floor, ...room }, rules));
}

export function floorPokemon(pokedex, { plan, run }, specialRules) {
  const teamIds = run.team.members.map((member) => member.pokemonId);
  const ids = new Set([
    ...teamIds,
    ...enemyIdsOf(plan),
    ...allyIdsOf(plan),
    ...plan.bosses,
    ...hostIds(plan, specialRules),
  ]);
  return [...ids].map((id) => pokedex.getPokemon(id));
}

export function floorTracks(pokedex, plan, bossTrack) {
  const tracks = plan.rooms.map((planned) => environmentOf(pokedex, plan, planned).music);
  return [...new Set([...tracks, bossTrack])];
}

export function roomTrack(visit, bossTrack) {
  return visit.bosses.length > 0 ? bossTrack : visit.environment.music;
}

export function roomNameOf({ planned, environment }, text) {
  return text.roomClasses[planned.roomClass] ?? environment.name;
}
