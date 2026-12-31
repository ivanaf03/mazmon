import Phaser from 'phaser';
import { ALL_DOORS_MASK } from '../rooms/place.js';

export const TEST_SETUP_KEY = 'testRoomSetup';
export const DOOR_COMBINATIONS = ALL_DOORS_MASK + 1;

export function defaultSetup(balance) {
  const { player, enemy, testRoom } = balance;
  return {
    playerId: player.pokemonId,
    enemyId: enemy.pokemonId,
    playerLevel: testRoom.level,
    heldItem: null,
    heldBerry: null,
    enemyLevel: testRoom.level,
    enemyCount: enemy.count,
    guardian: false,
    livingTerrain: false,
    immortal: true,
    roomId: null,
    environmentId: null,
    doorMask: ALL_DOORS_MASK,
    bossId: null,
    partnerId: null,
    bossFloor: testRoom.bossFloor,
    secondPhase: false,
    immortalPlayer: true,
  };
}

export function setupChoices(pokedex) {
  const drawnRooms = pokedex.allRooms().filter(({ isMirror }) => !isMirror);
  return {
    pokemonIds: pokedex.allPokemon().map((pokemon) => pokemon.id),
    heldItemIds: [null, ...pokedex.allHeldItems().map(({ id }) => id)],
    heldBerryIds: [null, ...pokedex.allBerries().map(({ id }) => id)],
    roomIds: [null, ...drawnRooms.map((room) => room.id)],
    environmentIds: [null, ...pokedex.allEnvironments().map((environment) => environment.id)],
    bossIds: pokedex
      .allBosses()
      .map((boss) => boss.pokemonId)
      .sort((first, second) => first - second),
    lastFloor: Math.max(...pokedex.allFloors().map((floor) => floor.id)),
  };
}

export function stepThrough(options, current, step) {
  return options[Phaser.Math.Wrap(options.indexOf(current) + step, 0, options.length)];
}
