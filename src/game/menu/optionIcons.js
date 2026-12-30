import { FILLS } from '../ui/theme.js';

const { markers } = FILLS.minimap;

export const OPTION_ICONS = {
  continue: { name: 'save', color: markers.garden },
  newRun: { name: 'play', color: FILLS.accent },
  capsule: { name: 'coin', color: FILLS.coin },
  wiki: { name: 'book', color: markers.lookout },
  stats: { name: 'stats', color: markers.item },
  ranking: { name: 'champion', color: markers.champion },
  settings: { name: 'gear', color: FILLS.pedestal.top },
  credits: { name: 'rest', color: markers.ally },
  testRoom: { name: 'flask', color: markers.altar },
};
