import { AMBIENCE_COLORS, DEPTHS } from '../ui/theme.js';

export function createAmbience(effects, { visit, room, layout, rules }) {
  const kind = visit.room.ambience;
  if (!kind) return;
  const { left, right, top, bottom } = layout.interior;
  const { tileSize } = room.model;
  const corner = room.toWorld({ x: left * tileSize, y: top * tileSize });
  const area = {
    ...corner,
    width: (right - left + 1) * tileSize,
    height: (bottom - top + 1) * tileSize,
  };
  effects.dust(area, { ...rules[kind], color: AMBIENCE_COLORS[kind], depth: DEPTHS.effects });
}
