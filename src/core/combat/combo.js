const RUNNING_SHAPES = Object.freeze(['dash', 'wave', 'stream']);

function chainedAttack({ chain, finisher, ...attack }) {
  return {
    ...attack,
    power: attack.power * chain.powerRatio,
    effects: attack.effects.filter(({ id }) => !chain.withoutEffects.includes(id)),
    finisher: { ...finisher, power: finisher.power * chain.powerRatio },
  };
}

export function comboOf({ attack, followUps = [] }) {
  if (!attack.chain) return { opening: attack, followUps };
  const opening = chainedAttack(attack);
  const { gapMs } = attack.chain;
  const repeats = attack.finisher.every - 1;
  return {
    opening,
    followUps: Array.from({ length: repeats }, () => ({ attack: opening, gapMs })),
  };
}

export function performanceMs({ shape, settings }) {
  return RUNNING_SHAPES.includes(shape) ? settings.durationMs : 0;
}
