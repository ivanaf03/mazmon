import { enemyMaxHealth, enemySpeed, playerMaxHealth, playerSpeed } from './derivedStats.js';
import { createHealth } from './health.js';

const ROLE_FORMULAS = {
  player: { maxHealth: playerMaxHealth, speed: playerSpeed },
  enemy: { maxHealth: enemyMaxHealth, speed: enemySpeed },
};

export function createCombatant({ pokemon, role }, formulas) {
  const derive = ROLE_FORMULAS[role];
  if (!derive) throw new Error(`Unknown combat role ${role}`);
  return {
    pokemonId: pokemon.id,
    attack: pokemon.stats.attack,
    speed: derive.speed(pokemon.stats.speed, formulas),
    health: createHealth(derive.maxHealth(pokemon.stats.health, formulas)),
  };
}
