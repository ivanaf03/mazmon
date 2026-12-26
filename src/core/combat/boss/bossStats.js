import { createCombatant } from '../combatant.js';
import { enemyMaxHealth, playerSpeed } from '../derivedStats.js';
import { createHealth } from '../health.js';

const BOSS_ROLE = 'enemy';
const NO_CRITICALS = 0;
const SLOW_STATUS = 'slow';
const LOB_SHAPE = 'lob';
const FULL_IMPACT = 1;
const PROJECTILE_SHAPE = 'projectile';
const OBSTACLE_RULES = { passes: 'pass', blocked: 'block' };

export function bossMaxHealth(healthRating, floorMultiplier, { formulas, health }) {
  return Math.round(
    enemyMaxHealth(healthRating, formulas) * health.enemyMultiplier * floorMultiplier,
  );
}

export function createBossCombatant(pokemon, { healthMultiplier, formulas, boss }) {
  const combatant = createCombatant({ pokemon, role: BOSS_ROLE }, formulas);
  return {
    ...combatant,
    health: createHealth(
      bossMaxHealth(pokemon.stats.health, healthMultiplier, { formulas, health: boss.health }),
    ),
  };
}

export function bossPatternAttack(pattern, { type, damageMultiplier }) {
  return {
    id: `boss-${type}-${pattern.id}`,
    name: pattern.name,
    type,
    power: pattern.power * damageMultiplier,
    critChance: NO_CRITICALS,
    impact: FULL_IMPACT,
    effects: pattern.effects,
  };
}

export function bossShotAttack(attack, { shot, passesObstacles }) {
  return {
    ...attack,
    shape: PROJECTILE_SHAPE,
    range: shot.range,
    obstacles: passesObstacles ? OBSTACLE_RULES.passes : OBSTACLE_RULES.blocked,
    settings: {
      speed: shot.speed,
      radius: shot.radius,
      count: 1,
      spreadDegrees: 0,
      pierce: 0,
      homingTurnRate: 0,
    },
  };
}

function scaledSettings(attack, rangeMultiplier) {
  if (attack.shape !== LOB_SHAPE) return attack.settings;
  return { ...attack.settings, radius: attack.settings.radius * rangeMultiplier };
}

export function bossMoveAttack(attack, { move, damageMultiplier }) {
  return {
    ...attack,
    id: `boss-${attack.id}`,
    power: (move.power * damageMultiplier) / attack.expectedHits,
    range: attack.range * move.rangeMultiplier,
    critChance: NO_CRITICALS,
    settings: scaledSettings(attack, move.rangeMultiplier),
  };
}

export function adaptStatusForBoss(effect, { slowStrength, ignored }) {
  if (ignored.includes(effect.id)) return null;
  if (effect.id !== SLOW_STATUS) return effect;
  return { ...effect, speedMultiplier: 1 - (1 - effect.speedMultiplier) * slowStrength };
}

export function slowestSpeedOf(formulas, rating) {
  return playerSpeed(rating, formulas);
}

function scaledWait(phase, waitMultiplier) {
  return { ...phase, waitMs: Math.round(phase.waitMs * waitMultiplier) };
}

export function bossPhaseRules(defaults, overrides, waitMultiplier = 1) {
  return {
    first: scaledWait({ ...defaults.first, ...overrides.first }, waitMultiplier),
    second: scaledWait({ ...defaults.second, ...overrides.second }, waitMultiplier),
  };
}
