export const COMBAT_STYLES = Object.freeze({
  attacker: 'attacker',
  tank: 'tank',
  runner: 'runner',
  support: 'support',
});

function hinders({ effects, settings }, supportEffects) {
  const all = [...effects, ...(settings.web?.effects ?? [])];
  return all.some((effect) => supportEffects.includes(effect.id));
}

export function combatStyleOf({ stats }, primaryAttack, { supportEffects }) {
  if (hinders(primaryAttack, supportEffects)) return COMBAT_STYLES.support;
  const { attack, health, defense, speed } = stats;
  if ((health + defense) / 2 >= Math.max(attack, speed)) return COMBAT_STYLES.tank;
  return speed > attack ? COMBAT_STYLES.runner : COMBAT_STYLES.attacker;
}
