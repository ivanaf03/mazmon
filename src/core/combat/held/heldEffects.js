import { AILMENTS } from '../effects/statuses.js';
import { MATCHUPS } from '../effectiveness.js';

export const NO_EFFECTS = Object.freeze([]);

const ATTACK_BOOSTS = {
  typePower: ({ type }, { attackType }) => type === attackType,
  effectivePower: (effect, { matchup }) => matchup === MATCHUPS.effective,
  power: () => true,
};

export function fighterEffects({ held }) {
  return held?.effects ?? NO_EFFECTS;
}

function effectsWith(effects, id) {
  return effects.filter((effect) => effect.id === id);
}

function multiplierOf(effects, id) {
  return effectsWith(effects, id).reduce((total, { multiplier }) => total * multiplier, 1);
}

function amountOf(effects, id) {
  return effectsWith(effects, id).reduce((total, { amount }) => total + amount, 0);
}

export function hasEffect(effects, id) {
  return effects.some((effect) => effect.id === id);
}

export function attackModifiers(effects, attack) {
  return effects
    .filter((effect) => ATTACK_BOOSTS[effect.id]?.(effect, attack))
    .map(({ multiplier }) => ({ multiply: multiplier }));
}

export function resistanceModifiers(fighter) {
  const effects = fighterEffects(fighter);
  const evolving = fighter.held?.canEvolve ? multiplierOf(effects, 'evolvingResist') : 1;
  return [{ multiply: multiplierOf(effects, 'resist') * evolving }];
}

export function boostedRatings(ratings, effects, formulas) {
  return {
    ...ratings,
    attack: ratings.attack + amountOf(effects, 'attack'),
    defense: ratings.defense + amountOf(effects, 'defense'),
    health: ratings.health + amountOf(effects, 'maxHealth') / formulas.health.perPoint,
  };
}

export function resistedStatus(effects, status) {
  if (!AILMENTS.includes(status.id)) return status;
  const immunities = effectsWith(effects, 'immunity').flatMap(({ statuses }) => statuses);
  if (immunities.includes(status.id)) return null;
  return { ...status, durationMs: status.durationMs * multiplierOf(effects, 'ailmentDuration') };
}

export function criticalBonus(effects) {
  return effectsWith(effects, 'critChance').reduce((total, { bonus }) => total + bonus, 0);
}

export const cooldownMultiplier = (effects) => multiplierOf(effects, 'cooldown');
export const speedMultiplier = (effects) => multiplierOf(effects, 'speed');
export const healingMultiplier = (effects) => multiplierOf(effects, 'healing');
export const experienceMultiplier = (effects) => multiplierOf(effects, 'experience');

export function benchShareOf(effects) {
  return effectsWith(effects, 'benchExperience').reduce(
    (highest, { share }) => Math.max(highest, share),
    0,
  );
}
