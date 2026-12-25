import { attackTraits } from '../../core/wiki/attackTraits.js';
import { fillTemplate, formatNumber, formatPercent } from '../ui/format.js';

const MS_PER_SECOND = 1000;
const PERCENT = 100;
const RATIO_KEY = /(multiplier|ratio|chance)$/i;
const MILLISECONDS_KEY = /Ms$/;
const DISTANCE_KEY = /^(range|radius)$/;

function formatValue(key, value, { text, tileSize }) {
  if (MILLISECONDS_KEY.test(key)) return formatNumber(value / MS_PER_SECOND, text);
  if (RATIO_KEY.test(key)) return formatPercent(value * PERCENT, text);
  if (DISTANCE_KEY.test(key)) return formatNumber(value / tileSize, text);
  return formatNumber(value, text);
}

function formatValues(values, units) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, formatValue(key, value, units)]),
  );
}

export const STAT_KEYS = ['shape', 'power', 'cooldown', 'range'];

export function describeStats(attack, units) {
  const movesText = units.text.wiki.moves;
  const values = {
    ...formatValues(
      { power: attack.power, cooldownMs: attack.cooldownMs, range: attack.range },
      units,
    ),
    shape: movesText.shapes[attack.shape],
  };
  return STAT_KEYS.map((key) => fillTemplate(movesText[key], values));
}

export function describeTraits(attack, units) {
  const { traits } = units.text.wiki.moves;
  return attackTraits(attack).map((trait) =>
    fillTemplate(traits[trait.id], formatValues(trait.values, units)),
  );
}

export function describeEffects(effects, { traits, units }) {
  return effects.map(({ id, ...values }) => fillTemplate(traits[id], formatValues(values, units)));
}

export function describeSingleTypeBonus(cooldownMultiplier, text) {
  const percent = formatPercent((1 - cooldownMultiplier) * PERCENT, text);
  return fillTemplate(text.wiki.moves.singleType, { percent });
}
