import { attackTraits } from '../../core/wiki/attackTraits.js';
import { fillTemplate, formatNumber, formatPercent } from '../ui/format.js';

const MS_PER_SECOND = 1000;
const PERCENT = 100;
const RATIO_KEY = /(multiplier|ratio|chance)$/i;
const MILLISECONDS_KEY = /Ms$/;

function formatValue(key, value, text) {
  if (MILLISECONDS_KEY.test(key)) return formatNumber(value / MS_PER_SECOND, text);
  if (RATIO_KEY.test(key)) return formatPercent(value * PERCENT, text);
  return formatNumber(value, text);
}

function formatValues(values, text) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, formatValue(key, value, text)]),
  );
}

export const STAT_KEYS = ['shape', 'power', 'cooldown', 'range'];

export function describeStats(attack, text) {
  const movesText = text.wiki.moves;
  const values = {
    ...formatValues(
      { power: attack.power, cooldownMs: attack.cooldownMs, range: attack.range },
      text,
    ),
    shape: movesText.shapes[attack.shape],
  };
  return STAT_KEYS.map((key) => fillTemplate(movesText[key], values));
}

export function describeTraits(attack, text) {
  const { traits } = text.wiki.moves;
  return attackTraits(attack).map((trait) =>
    fillTemplate(traits[trait.id], formatValues(trait.values, text)),
  );
}

export function describeEffects(effects, { traits, text }) {
  return effects.map(({ id, ...values }) => fillTemplate(traits[id], formatValues(values, text)));
}

export function describeSingleTypeBonus(cooldownMultiplier, text) {
  const percent = formatPercent((1 - cooldownMultiplier) * PERCENT, text);
  return fillTemplate(text.wiki.moves.singleType, { percent });
}
