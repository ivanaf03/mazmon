import { fillTemplate, formatNumber, formatPercent } from './format.js';

const FULL_PERCENT = 100;
const MS_PER_SECOND = 1000;
const GROWING_EFFECTS = [
  'regen',
  'typeRegen',
  'typeWear',
  'healOnHit',
  'healOnKill',
  'thorns',
  'maxHealth',
  'healOnWeakness',
  'discharge',
];

export function describeEffects({ effects }, { text, typeChart }) {
  const { separator, statusSeparator, lastStatusSeparator, statusNames, ...templates } =
    text.heldEffects;
  const percent = (ratio) => formatPercent(ratio * FULL_PERCENT, text);
  const seconds = (milliseconds) => formatNumber(milliseconds / MS_PER_SECOND, text);
  const signed = (change) => `${change > 0 ? '+' : '-'}${percent(Math.abs(change))}`;

  function listStatuses(statuses) {
    const names = statuses.map((id) => statusNames[id]);
    if (names.length < 2) return names.join('');
    return `${names.slice(0, -1).join(statusSeparator)}${lastStatusSeparator}${names.at(-1)}`;
  }

  function valuesOf(effect) {
    const {
      type,
      amount,
      multiplier = 1,
      speedMultiplier = 1,
      bonus = 0,
      step = 0,
      chance = 0,
      healthRatio = 0,
      damageRatio = 0,
      share = 0,
      teamRatio = 0,
      targets,
      hits,
      statuses = [],
    } = effect;
    return {
      type: typeChart[type]?.name,
      amount,
      targets,
      hits,
      gain: percent(Math.abs(multiplier - 1)),
      factor: formatNumber(multiplier, text),
      change: signed(multiplier - 1),
      quickness: percent(speedMultiplier - 1),
      bonus: percent(bonus),
      step: percent(step),
      chance: percent(chance),
      ratio: percent(healthRatio),
      damage: percent(damageRatio),
      share: percent(share),
      teamShare: percent(teamRatio),
      statuses: listStatuses(statuses),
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
