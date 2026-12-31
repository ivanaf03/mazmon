import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { pickHome } from '../../core/dungeon/places.js';
import { pickOne } from '../../core/random/pick.js';
import { roomRandom } from '../../core/random/rng.js';

export const CHALLENGE_CLASSES = [ROOM_CLASSES.dojo, ROOM_CLASSES.champion];
const REST_LIKE_CLASSES = [
  ...CHALLENGE_CLASSES,
  ROOM_CLASSES.nest,
  ROOM_CLASSES.stone,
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

function homeOf(pokedex, { seed, floor }, { cell, ally }) {
  const roll = roomRandom(seed, floor, cell);
  const type = pickOne(pokedex.getPokemon(ally).types, roll);
  return pickHome(pokedex.roomsOfClass(ROOM_CLASSES.combat), type, roll);
}

function roomFor(pokedex, plan, planned) {
  const { encounter, roomClass } = planned;
  if (encounter) return pokedex.getRoom(encounter.template);
  if (roomClass === ROOM_CLASSES.ally) return homeOf(pokedex, plan, planned);
  const templateClass = REST_LIKE_CLASSES.includes(roomClass) ? ROOM_CLASSES.rest : roomClass;
  return pokedex.roomsOfClass(templateClass)[0];
}

function environmentIdFor(pokedex, { roomClass, ally }) {
  if (roomClass === ROOM_CLASSES.legend) return pokedex.getLegend(ally).environment;
  return CLASS_ENVIRONMENTS[roomClass];
}

export function placeOf(pokedex, plan, planned) {
  const room = roomFor(pokedex, plan, planned);
  const own = room.environment ?? environmentIdFor(pokedex, planned);
  return { room, environment: pokedex.getEnvironment(own ?? plan.environment) };
}

export function floorTracks(pokedex, plan, bossTrack) {
  const tracks = plan.rooms.map((planned) => placeOf(pokedex, plan, planned).environment.music);
  return [...new Set([...tracks, bossTrack])];
}
