import { allyIdsOf, enemyIdsOf, roomOf } from '../../core/dungeon/floorPlan.js';
import { sidesFromNeighbors } from '../../core/rooms/doors.js';
import { isCleared } from '../../core/run/runState.js';
import { leaderOf } from '../../core/run/team.js';
import { choosePlace, sideNames } from '../rooms/place.js';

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

export function runVisit({ pokedex, layout }, { plan, run }) {
  const planned = roomOf(plan, run.currentRoom);
  const { encounter } = planned;
  const enemyIds = encounter && !isCleared(run, planned.cell) ? encounter.enemies : [];
  return {
    planned,
    room: templateOf(pokedex, planned),
    environment: environmentOf(pokedex, plan, encounter),
    sides: sidesFromNeighbors(sideNames(layout), planned.doors),
    player: pokedex.getPokemon(leaderOf(run.team).pokemonId),
    enemies: enemyIds.map((id) => pokedex.getPokemon(id)),
  };
}

export function testVisit({ pokedex, layout }, setup, roll) {
  const enemy = pokedex.getPokemon(setup.enemyId);
  return {
    ...choosePlace({ pokedex, layout, setup }, roll),
    planned: null,
    player: pokedex.getPokemon(setup.playerId),
    enemies: Array.from({ length: setup.enemyCount }, () => enemy),
  };
}

export function floorPokemon(pokedex, { plan, run }) {
  const teamIds = run.team.members.map((member) => member.pokemonId);
  const ids = new Set([...teamIds, ...enemyIdsOf(plan), ...allyIdsOf(plan)]);
  return [...ids].map((id) => pokedex.getPokemon(id));
}

export function roomNameOf(planned, { typeChart, text }) {
  const { encounter, roomClass } = planned;
  if (!encounter) return text.roomClasses[roomClass];
  return encounter.type ? typeChart[encounter.type].name : text.mixed;
}
