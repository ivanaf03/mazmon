import {
  AILMENTS,
  NO_STATUSES,
  applyStatus,
  updateStatuses,
  vulnerabilityModifiers,
} from './effects/statuses.js';
import { createHealth, healHealth, isDead, resizeHealth, takeDamage, takeHit } from './health.js';
import { applyModifiers } from './modifiers.js';
import { levelGrowth, maxHealthAt, speedAt } from './stats.js';

const IMMORTAL_MINIMUM_HEALTH = 1;
const FULL_IMPACT = 1;
const LAST_HEALTH = 1;

function leveledStats({ stats }, level, formulas) {
  return {
    level,
    growth: levelGrowth(level, formulas),
    attack: stats.attack,
    defense: stats.defense,
    speed: speedAt(stats.speed, level, formulas),
  };
}

export function createCombatant(options, formulas) {
  const { pokemon, level, immortal = false, invulnerabilityMs = 0 } = options;
  const minimumHealth = immortal ? IMMORTAL_MINIMUM_HEALTH : 0;
  return {
    pokemonId: pokemon.id,
    types: pokemon.types,
    ...leveledStats(pokemon, level, formulas),
    health: createHealth(maxHealthAt(pokemon.stats.health, level, formulas), minimumHealth),
    invulnerabilityMs,
    statuses: NO_STATUSES,
  };
}

export function relevelCombatant(combatant, { pokemon, level }, formulas) {
  const max = maxHealthAt(pokemon.stats.health, level, formulas);
  return {
    ...combatant,
    ...leveledStats(pokemon, level, formulas),
    health: resizeHealth(combatant.health, max),
  };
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

export function wearCombatant(combatant, amount) {
  return hurtCombatant(combatant, Math.min(amount, combatant.health.current - LAST_HEALTH));
}

export function healCombatant(combatant, amount) {
  return { ...combatant, health: healHealth(combatant.health, amount) };
}

export function protectCombatant(combatant, until) {
  const invulnerableUntil = Math.max(combatant.health.invulnerableUntil, until);
  return { ...combatant, health: { ...combatant.health, invulnerableUntil } };
}

export function isBarelyStanding({ health }) {
  return health.minimum > 0 && health.current <= health.minimum;
}

export function dropMinimumHealth(combatant) {
  return { ...combatant, health: { ...combatant.health, minimum: 0 } };
}

export function retreatCombatant(combatant, healthRatio) {
  const current = Math.ceil(combatant.health.max * healthRatio);
  return { ...combatant, health: { ...combatant.health, minimum: 0, current } };
}

export function spareCombatant(combatant) {
  return { ...combatant, health: { ...combatant.health, minimum: LAST_HEALTH } };
}

export function addStatus(combatant, effect) {
  if (isDead(combatant.health)) return combatant;
  return { ...combatant, statuses: applyStatus(combatant.statuses, effect) };
}

export function cleanseCombatant(combatant) {
  const statuses = Object.fromEntries(
    Object.entries(combatant.statuses).filter(([id]) => !AILMENTS.includes(id)),
  );
  return { ...combatant, statuses };
}

export function tickCombatant(combatant, delta) {
  const { statuses, damage: dealt, ruptured } = updateStatuses(combatant.statuses, delta);
  const damage = Math.round(applyModifiers(dealt, vulnerabilityModifiers(combatant.statuses)));
  const ticked = { ...combatant, statuses };
  if (damage === 0) return { combatant: ticked, damage, ruptured };
  return { combatant: hurtCombatant(ticked, damage), damage, ruptured };
}

export function isDefeated(combatant) {
  return isDead(combatant.health);
}
