import { AILMENTS } from '../effects/statuses.js';
import { MATCHUPS } from '../effectiveness.js';
import { boostedRating } from '../stats.js';
import { BLUNDER_TALLIES } from './holders.js';

export const NO_EFFECTS = Object.freeze([]);

const NO_BOOST = 1;

const healthShareOf = ({ health }) => health.current / health.max;
const boostWhen = (isActive, { multiplier }) => (isActive ? multiplier : NO_BOOST);

const ATTACK_BOOSTS = {
  typePower: (effect, { attackType }) => boostWhen(effect.type === attackType, effect),
  typesPower: (effect, { attackType }) => boostWhen(effect.types.includes(attackType), effect),
  effectivePower: (effect, { matchup }) => boostWhen(matchup === MATCHUPS.effective, effect),
  power: ({ multiplier }) => multiplier,
  executePower: (effect, { target }) =>
    boostWhen(healthShareOf(target) <= effect.healthRatio, effect),
  openingPower: (effect, { target }) =>
    boostWhen(target.health.current === target.health.max, effect),
  distancePower: ({ bonus, distance: farthest }, { distance }) =>
    1 + bonus * Math.min(1, distance / farthest),
  closePower: (effect, { distance }) => boostWhen(distance <= effect.distance, effect),
  ailingPower: (effect, { target }) =>
    boostWhen(
      AILMENTS.some((id) => target.statuses[id]),
      effect,
    ),
  desperatePower: ({ bonus }, { holder }) => 1 + bonus * (1 - healthShareOf(holder)),
  streakPower: ({ id, step, bonus }, { held }) => 1 + Math.min(bonus, step * held.countOf(id)),
  teamPower: ({ bonus }, { held }) => 1 + bonus * held.allies,
  evolvingPower: (effect, { held }) => boostWhen(held.canEvolve, effect),
  blunderPower: (effect, { held }) => boostWhen(held.countOf(BLUNDER_TALLIES.armed) > 0, effect),
};

export function fighterEffects({ held }) {
  return held?.effects ?? NO_EFFECTS;
}

export function effectsWith(effects, id) {
  return effects.filter((effect) => effect.id === id);
}

export function multiplierOf(effects, id) {
  return effectsWith(effects, id).reduce((total, { multiplier }) => total * multiplier, 1);
}

function bonusOf(effects, id) {
  return effectsWith(effects, id).reduce((total, { bonus }) => total + bonus, 0);
}

export function hasEffect(effects, id) {
  return effects.some((effect) => effect.id === id);
}

export function attackModifiers(effects, strike) {
  return effects
    .filter(({ id }) => ATTACK_BOOSTS[id])
    .map((effect) => ({ multiply: ATTACK_BOOSTS[effect.id](effect, strike) }));
}

export function heldMatchup(effects, matchup) {
  const isSpared = matchup === MATCHUPS.resisted && hasEffect(effects, 'neverResisted');
  return isSpared ? MATCHUPS.neutral : matchup;
}

export function entryStatuses(effects) {
  const rages = effectsWith(effects, 'entryPower').map(({ multiplier, durationMs }) => ({
    id: 'rage',
    durationMs,
    damageMultiplier: multiplier,
  }));
  const hastes = effectsWith(effects, 'entrySpeed').map(({ multiplier, durationMs }) => ({
    id: 'haste',
    durationMs,
    speedMultiplier: multiplier,
  }));
  return [...rages, ...hastes];
}

export function resistanceModifiers(fighter) {
  const effects = fighterEffects(fighter);
  const evolving = fighter.held?.canEvolve ? multiplierOf(effects, 'evolvingResist') : 1;
  return [{ multiply: multiplierOf(effects, 'resist') * evolving }];
}

function swappedRatings(ratings, effects) {
  if (!hasEffect(effects, 'swapStats')) return ratings;
  return { ...ratings, attack: ratings.defense, defense: ratings.attack };
}

export function boostedRatings(ownRatings, effects, { damage, health }) {
  const ratings = swappedRatings(ownRatings, effects);
  const attack = { base: damage.base, perPoint: damage.perAttack / damage.ratingScale };
  return {
    ...ratings,
    attack: boostedRating(ratings.attack, bonusOf(effects, 'attack'), attack),
    defense: ratings.defense * (1 + bonusOf(effects, 'defense')),
    health: boostedRating(ratings.health, bonusOf(effects, 'maxHealth'), health),
  };
}

export function resistedStatus(effects, status) {
  if (!AILMENTS.includes(status.id)) return status;
  const immunities = effectsWith(effects, 'immunity').flatMap(({ statuses }) => statuses);
  if (immunities.includes(status.id)) return null;
  return { ...status, durationMs: status.durationMs * multiplierOf(effects, 'ailmentDuration') };
}

export const criticalBonus = (effects) => bonusOf(effects, 'critChance');

export function criticalMultiplier(effects, usual) {
  return Math.max(usual, ...effectsWith(effects, 'critDamage').map(({ multiplier }) => multiplier));
}

export const cooldownMultiplier = (effects) => multiplierOf(effects, 'cooldown');
export const speedMultiplier = (effects) => multiplierOf(effects, 'speed');
export const healingMultiplier = (effects) => multiplierOf(effects, 'healing');
export const inflictedDurationMultiplier = (effects) => multiplierOf(effects, 'inflictedDuration');
export const experienceMultiplier = (effects) => multiplierOf(effects, 'experience');

export function benchShareOf(effects) {
  return effectsWith(effects, 'benchExperience').reduce(
    (highest, { share }) => Math.max(highest, share),
    0,
  );
}
