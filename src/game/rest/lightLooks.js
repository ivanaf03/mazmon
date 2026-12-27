import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { FILLS } from '../ui/theme.js';

export const LIGHT_LOOKS = {
  dim: {
    color: FILLS.restLight.dim,
    sound: SOUND_EVENTS.itemFound,
    room: { scale: 1.6, alpha: 0.35, motes: 6 },
    stage: { pace: 0.6, scale: 5, alpha: 0.4, threads: 16, shake: 0 },
  },
  strong: {
    color: FILLS.restLight.strong,
    sound: SOUND_EVENTS.revived,
    room: { scale: 2.6, alpha: 0.5, motes: 14 },
    stage: { pace: 1, scale: 7, alpha: 0.55, threads: 40, shake: 0.004 },
  },
  radiant: {
    color: FILLS.restLight.radiant,
    sound: SOUND_EVENTS.evolutionDone,
    room: { scale: 4, alpha: 0.65, motes: 28 },
    stage: { pace: 1.8, scale: 10, alpha: 0.7, threads: 80, shake: 0.01 },
  },
};
