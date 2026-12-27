import { fillTemplate, formatNumber, formatPercent } from './format.js';

const FULL_PERCENT = 100;
const MS_PER_SECOND = 1000;
const GROWING_EFFECTS = [
  'regen',
  'typeRegen',
  'typeWear',
  'healOnHit',
  'thorns',
  'maxHealth',
  'healOnWeakness',
];

export function describeEffects({ effects }, { text, typeChart }) {
  const { separator, statusSeparator, statusNames, ...templates } = text.heldEffects;
  const percent = (ratio) => formatPercent(ratio * FULL_PERCENT, text);
  const seconds = (milliseconds) => formatNumber(milliseconds / MS_PER_SECOND, text);
  const signed = (change) => `${change > 0 ? '+' : '-'}${percent(Math.abs(change))}`;

  function valuesOf(effect) {
    const {
      type,
      amount,
      multiplier = 1,
      bonus = 0,
      chance = 0,
      healthRatio = 0,
      share = 0,
      statuses = [],
    } = effect;
    return {
      type: typeChart[type]?.name,
      amount,
      gain: percent(Math.abs(multiplier - 1)),
      change: signed(multiplier - 1),
      bonus: percent(bonus),
      chance: percent(chance),
      ratio: percent(healthRatio),
      share: percent(share),
      statuses: statuses.map((id) => statusNames[id]).join(statusSeparator),
      every: seconds(effect.everyMs ?? 0),
      rest: seconds(effect.restMs ?? 0),
      duration: seconds(effect.durationMs ?? 0),
    };
  }

  return effects
    .map((effect) => fillTemplate(templates[effect.id], valuesOf(effect)))
    .join(separator);
}

export function growsWithLevel({ effects }) {
  return effects.some(({ id }) => GROWING_EFFECTS.includes(id));
}
