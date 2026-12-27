import { copiesPatterns, isTypeWave } from '../../core/combat/boss/arsenal.js';
import { pickOne } from '../../core/random/pick.js';

const WAVE_STATES = Object.freeze({ none: 'none', due: 'due', running: 'running' });

export function createTypeCycle({ patternSets, choices, cycleMs, hasWave, roll, onChange }) {
  let current = null;
  let elapsedMs = 0;
  let wave = WAVE_STATES.none;

  function typesWhileCopying() {
    const types = patternSets.map((patternSet) =>
      copiesPatterns(patternSet) ? current : patternSet.type,
    );
    return [...new Set(types)];
  }

  function next() {
    current = pickOne(
      choices.filter((type) => type !== current),
      roll,
    );
    elapsedMs = 0;
    if (hasWave) wave = WAVE_STATES.due;
    onChange(current, typesWhileCopying());
  }

  return {
    next,
    current: () => current,
    accepts: (entry) => isTypeWave(entry) === (wave === WAVE_STATES.due),
    begin(entry) {
      if (isTypeWave(entry)) wave = WAVE_STATES.running;
    },
    finish() {
      if (wave === WAVE_STATES.running) wave = WAVE_STATES.none;
    },
    advance(delta) {
      if (current === null || wave !== WAVE_STATES.none) return;
      elapsedMs += delta;
      if (elapsedMs >= cycleMs()) next();
    },
  };
}
