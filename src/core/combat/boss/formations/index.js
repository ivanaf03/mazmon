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
  [COPY_FORMATION]: copy,
});

const PHASES = ['first', 'second'];

export function findUnfairPatterns(patterns, limits) {
  return patterns.flatMap((pattern) => {
    const formation = FORMATIONS[pattern.formation];
    if (!formation) return [`${pattern.type}: unknown formation ${pattern.formation}`];
    return PHASES.filter((phase) => !formation.isEscapable(pattern.phases[phase], limits)).map(
      (phase) => `${pattern.type} › phases.${phase}: no reachable safe spot at the slowest speed`,
    );
  });
}

export function planAttack(pattern, phase, situation) {
  return FORMATIONS[pattern.formation].plan(pattern.phases[phase], situation);
}
