import { RARITY_COLORS } from './theme.js';

export const rarityColorOf = ({ rarity }) => RARITY_COLORS[rarity] ?? null;
