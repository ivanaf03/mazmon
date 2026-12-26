export const COMBAT_ROLES = Object.freeze({
  chaser: 'chaser',
  shooter: 'shooter',
  tank: 'tank',
  support: 'support',
});

const RANGED_ROLES = new Set([COMBAT_ROLES.shooter, COMBAT_ROLES.support]);

export function combatRoleOf(pokemon, primaryAttack, { meleeRange, supportEffects }) {
  if (primaryAttack.effects.some((effect) => supportEffects.includes(effect.id))) {
    return COMBAT_ROLES.support;
  }
  if (primaryAttack.range > meleeRange) return COMBAT_ROLES.shooter;
  const { health, defense, attack, speed } = pokemon.stats;
  return (health + defense) / 2 >= Math.max(attack, speed) ? COMBAT_ROLES.tank : COMBAT_ROLES.chaser;
}

export function isRangedRole(role) {
  return RANGED_ROLES.has(role);
}
