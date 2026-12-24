import { applyModifiersAndRound } from './modifiers.js';

function linear({ base, perPoint }, rating) {
  return base + perPoint * rating;
}

export function playerMaxHealth(health, formulas, modifiers = []) {
  return applyModifiersAndRound(linear(formulas.playerHealth, health), modifiers);
}

export function enemyMaxHealth(health, formulas, modifiers = []) {
  return applyModifiersAndRound(linear(formulas.enemyHealth, health), modifiers);
}

export function playerSpeed(speed, formulas, modifiers = []) {
  return applyModifiersAndRound(linear(formulas.playerSpeed, speed), modifiers);
}

export function enemySpeed(speed, formulas, modifiers = []) {
  const raw = linear(formulas.playerSpeed, speed) * formulas.enemySpeedRatio;
  return applyModifiersAndRound(raw, modifiers);
}
