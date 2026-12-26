import { enemyMaxHealth, enemySpeed, playerMaxHealth, playerSpeed } from './derivedStats.js';
import { NO_STATUSES, applyStatus, updateStatuses } from './effects/statuses.js';
import { createHealth, healHealth, isDead, takeDamage, takeHit } from './health.js';

const ROLE_FORMULAS = {
  player: { maxHealth: playerMaxHealth, speed: playerSpeed },
  enemy: { maxHealth: enemyMaxHealth, speed: enemySpeed },
};

const IMMORTAL_MINIMUM_HEALTH = 1;
const FULL_IMPACT = 1;

export function createCombatant(options, formulas) {
  const { pokemon, role, immortal = false, invulnerabilityMs = 0 } = options;
  const derive = ROLE_FORMULAS[role];
  if (!derive) throw new Error(`Unknown combat role ${role}`);
  const minimumHealth = immortal ? IMMORTAL_MINIMUM_HEALTH : 0;
  return {
    pokemonId: pokemon.id,
    types: pokemon.types,
    attack: pokemon.stats.attack,
    speed: derive.speed(pokemon.stats.speed, formulas),
    health: createHealth(derive.maxHealth(pokemon.stats.health, formulas), minimumHealth),
    invulnerabilityMs,
    statuses: NO_STATUSES,
  };
}

export function tuneCombatant(combatant, { damageCap = null, healthMultiplier = 1 }) {
  const attack = damageCap === null ? combatant.attack : Math.min(combatant.attack, damageCap);
  if (healthMultiplier === 1) return { ...combatant, attack };
  const max = Math.round(combatant.health.max * healthMultiplier);
  return { ...combatant, attack, health: { ...combatant.health, max, current: max } };
}

function withHealth(combatant, health) {
  const statuses = isDead(health) ? NO_STATUSES : combatant.statuses;
  return { ...combatant, health, statuses };
}

export function hitCombatant(combatant, { amount, impact = FULL_IMPACT }, now) {
  const hit = takeHit(combatant.health, amount, now, combatant.invulnerabilityMs * impact);
  return { combatant: withHealth(combatant, hit.health), landed: hit.landed };
}

export function hurtCombatant(combatant, amount) {
  return withHealth(combatant, takeDamage(combatant.health, amount));
}

export function healCombatant(combatant, amount) {
  return { ...combatant, health: healHealth(combatant.health, amount) };
}

export function addStatus(combatant, effect) {
  if (isDead(combatant.health)) return combatant;
  return { ...combatant, statuses: applyStatus(combatant.statuses, effect) };
}

export function tickCombatant(combatant, delta) {
  const { statuses, damage } = updateStatuses(combatant.statuses, delta);
  const ticked = { ...combatant, statuses };
  if (damage === 0) return { combatant: ticked, damage };
  return { combatant: hurtCombatant(ticked, damage), damage };
}

export function isDefeated(combatant) {
  return isDead(combatant.health);
}
