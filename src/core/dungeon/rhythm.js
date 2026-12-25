import { pickWeighted } from '../random/pick.js';

export const RHYTHMS = Object.freeze({ quiet: 'quiet', normal: 'normal', intense: 'intense' });

export function pickRhythms(cells, { rules, neighborsOf }, roll) {
  const names = Object.keys(rules.rhythms);
  const chosen = new Map();
  for (const cell of cells) {
    const picked = pickWeighted(names, (name) => rules.rhythms[name].weight, roll);
    const nextToIntense = neighborsOf(cell).some((other) => chosen.get(other) === RHYTHMS.intense);
    chosen.set(cell, picked === RHYTHMS.intense && nextToIntense ? RHYTHMS.normal : picked);
  }
  return chosen;
}
