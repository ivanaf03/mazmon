import { copiesPatterns } from '../../core/combat/boss/arsenal.js';
import { pickOne } from '../../core/random/pick.js';

export function createTypeCycle({ patternSets, choices, cycleMs, roll, onChange }) {
  let current = null;
  let elapsedMs = 0;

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
    onChange(current, typesWhileCopying());
  }

  return {
    next,
    current: () => current,
    advance(delta) {
      if (current === null) return;
      elapsedMs += delta;
      if (elapsedMs >= cycleMs) next();
    },
  };
}
