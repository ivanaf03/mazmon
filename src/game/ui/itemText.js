import { fillTemplate, formatNumber, formatPercent } from './format.js';

const FULL_PERCENT = 100;
const MS_PER_SECOND = 1000;

function lowerFirst(sentence) {
  return `${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
}

export function describeEffects({ effects }, { text, typeChart }) {
  const {
    separator,
    statusSeparator,
    lastStatusSeparator,
    typeSeparator,
    statusNames,
    kin,
    kinSeparator,
    lastKinSeparator,
    kinChangeSeparator,
    lastKinChangeSeparator,
    kinChanges,
    ...templates
  } = text.heldEffects;
  const percent = (ratio) => formatPercent(ratio * FULL_PERCENT, text);
  const seconds = (milliseconds) => formatNumber(milliseconds / MS_PER_SECOND, text);
  const signed = (change) => `${change > 0 ? '+' : '-'}${percent(Math.abs(change))}`;
  const typeNames = (types) => types.map((id) => typeChart[id].name).join(typeSeparator);

  function listOf(names, [middle, last]) {
    if (names.length < 2) return names.join('');
    return `${names.slice(0, -1).join(middle)}${last}${names.at(-1)}`;
  }

  const listStatuses = (statuses) =>
    listOf(
      statuses.map((id) => statusNames[id]),
      [statusSeparator, lastStatusSeparator],
    );
  const listKin = (types) =>
    listOf(
      types.map((id) => typeChart[id].name),
      [kinSeparator, lastKinSeparator],
    );

  function valuesOf(effect) {
    const {
      type,
      types = [],
      multiplier = 1,
      speedMultiplier = 1,
      powerMultiplier = 1,
      boostMultiplier = 1,
      powerRatio = 0,
      bonus = 0,
      step = 0,
      chance = 0,
      healthRatio = 0,
      damageRatio = 0,
      share = 0,
      teamRatio = 0,
      statuses = [],
    } = effect;
    return {
      type: typeChart[type]?.name,
      types: typeNames(types),
      targets: effect.targets,
      hits: effect.hits,
      extra: effect.extra,
      count: effect.count,
      shots: effect.shots,
      shards: effect.shards,
      gain: percent(Math.abs(multiplier - 1)),
      total: percent(multiplier),
      change: signed(multiplier - 1),
      quickness: percent(speedMultiplier - 1),
      reflected: percent(powerMultiplier),
      boost: percent(boostMultiplier - 1),
      power: percent(powerRatio),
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
      boostDuration: seconds(effect.boostMs ?? 0),
    };
  }

  function partsOf({ forTypes, kin: kinship, ...effect }) {
    const sentence = fillTemplate(templates[effect.id], valuesOf(effect));
    if (forTypes) return { kinTypes: listKin(forTypes), change: lowerFirst(sentence) };
    if (!kinship) return { sentence };
    const { types, ...overrides } = kinship;
    const change = fillTemplate(kinChanges[effect.id], valuesOf({ ...effect, ...overrides }));
    return { sentence, kinTypes: listKin(types), change };
  }

  function kinSentences(parts) {
    const changesByKin = Map.groupBy(
      parts.filter(({ kinTypes }) => kinTypes),
      ({ kinTypes }) => kinTypes,
    );
    return [...changesByKin].map(([kinTypes, kinParts]) => {
      const changes = kinParts.map(({ change }) => change);
      const effect = listOf(changes, [kinChangeSeparator, lastKinChangeSeparator]);
      return fillTemplate(kin, { kinTypes, effect });
    });
  }

  const parts = effects.map(partsOf);
  const sentences = parts.map(({ sentence }) => sentence).filter(Boolean);
  return [...sentences, ...kinSentences(parts)].join(separator);
}
