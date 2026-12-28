import { isEvolved } from '../dungeon/stages.js';

export function canStartRun(pokemon) {
  return !isEvolved(pokemon);
}
