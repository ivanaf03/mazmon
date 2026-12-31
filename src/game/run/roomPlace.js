import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { pickHome } from '../../core/dungeon/places.js';
import { pickOne } from '../../core/random/pick.js';
import { roomRandom } from '../../core/random/rng.js';

export const CHALLENGE_CLASSES = [ROOM_CLASSES.dojo, ROOM_CLASSES.champion];

function roomIn(pokedex, roomClass, environmentId) {
  return pokedex.roomsOfClass(roomClass).find(({ environment }) => environment === environmentId);
}

function finaleOf(pokedex, pokemonId) {
  return pokedex.allFloors().find(({ finalBoss }) => finalBoss?.pokemonId === pokemonId)?.finalBoss;
}

export function arenaOf(pokedex, bossIds) {
  const finale = bossIds.map((id) => finaleOf(pokedex, id)).find(Boolean);
  if (finale) return roomIn(pokedex, ROOM_CLASSES.boss, finale.environment);
  const [mainType] = pokedex.getPokemon(bossIds[0]).types;
  return roomIn(pokedex, ROOM_CLASSES.boss, pokedex.environmentForType(mainType).id);
}

function homeOf(pokedex, allyId, roll) {
  const type = pickOne(pokedex.getPokemon(allyId).types, roll);
  return pickHome(pokedex.roomsOfClass(ROOM_CLASSES.combat), type, roll);
}

function roomFor(pokedex, { seed, floor, bosses }, { cell, roomClass, encounter, ally }) {
  if (encounter) return pokedex.getRoom(encounter.template);
  if (roomClass === ROOM_CLASSES.boss) return arenaOf(pokedex, bosses);
  if (roomClass === ROOM_CLASSES.legend) {
    return roomIn(pokedex, roomClass, pokedex.getLegend(ally).environment);
  }
  const roll = roomRandom(seed, floor, cell);
  if (roomClass === ROOM_CLASSES.ally) return homeOf(pokedex, ally, roll);
  return pickOne(pokedex.roomsOfClass(roomClass), roll);
}

export function placeOf(pokedex, plan, planned) {
  const room = roomFor(pokedex, plan, planned);
  return { room, environment: pokedex.getEnvironment(room.environment) };
}

export function floorTracks(pokedex, plan, bossTrack) {
  const tracks = plan.rooms.map((planned) => placeOf(pokedex, plan, planned).environment.music);
  return [...new Set([...tracks, bossTrack])];
}
