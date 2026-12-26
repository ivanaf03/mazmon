import { ambush } from './ambush.js';
import { bands } from './bands.js';
import { cone } from './cone.js';
import { dash } from './dash.js';
import { ring } from './ring.js';
import { scatter } from './scatter.js';
import { spiral } from './spiral.js';
import { spokes } from './spokes.js';
import { trail } from './trail.js';
import { volley } from './volley.js';
import { march } from './march.js';
import { leap } from './leap.js';
import { ricochet } from './ricochet.js';
import { slashes } from './slashes.js';
import { implosion } from './implosion.js';
import { curtain } from './curtain.js';
import { creep } from './creep.js';
import { orbit } from './orbit.js';
import { roamers } from './roamers.js';
import { clones } from './clones.js';
import { cocoon } from './cocoon.js';
import { slowedSettings } from './slowdown.js';
import { inOrder } from './waves.js';

export const COPY_FORMATION = 'copy';

const copy = { isEscapable: () => true };

export const FORMATIONS = Object.freeze({
  scatter,
  bands,
  spokes,
  dash,
  ring,
  cone,
  spiral,
  ambush,
  trail,
  volley,
  march,
  leap,
  ricochet,
  slashes,
  implosion,
  curtain,
  creep,
  orbit,
  roamers,
  clones,
  cocoon,
  [COPY_FORMATION]: copy,
});

const PHASES = ['first', 'second'];

function unfairPhases({ type, patterns }, limits) {
  return patterns.flatMap((pattern) => {
    const { isEscapable } = FORMATIONS[pattern.formation];
    return PHASES.filter((phase) => pattern.phases[phase])
      .filter((phase) => !isEscapable(pattern.phases[phase], limits))
      .map((phase) => `${type} › ${pattern.id} › ${phase}: no reachable safe spot`);
  });
}

export function findUnfairPatterns(patternSets, limits) {
  return patternSets.flatMap((patternSet) => unfairPhases(patternSet, limits));
}

export function planAttack(pattern, { phase, slowdown, situation }) {
  const settings = slowedSettings(pattern.phases[phase], slowdown);
  const planned = FORMATIONS[pattern.formation].plan(settings, situation);
  return { ...planned, steps: inOrder(planned.steps) };
}
