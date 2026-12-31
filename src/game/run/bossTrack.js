import { shuffle } from '../../core/random/pick.js';
import { createRandom } from '../../core/random/rng.js';
import { BOSS_TRACKS, MUSIC_TRACKS } from '../audio/soundEvents.js';
import { finaleOf } from './roomPlace.js';

const MUSIC_CHANNEL = 'bossMusic';

export function bossTrackOf(pokedex, { seed, floor, bosses }) {
  if (bosses.some((id) => finaleOf(pokedex, id))) return MUSIC_TRACKS.finale;
  const order = shuffle(BOSS_TRACKS, createRandom(seed).channel(MUSIC_CHANNEL));
  return order[(floor - 1) % order.length];
}
