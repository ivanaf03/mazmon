import { waveFront } from '../../core/combat/boss/areas.js';
import { fillArea, fillRingBand, strokeArea } from './areaDrawing.js';

function lerp(from, to, progress) {
  return from + (to - from) * progress;
}

export function createFlatMarks({ visuals, lineWidth }) {
  return {
    warning({ graphics, area, color }, progress) {
      const alpha = lerp(visuals.warnAlpha.from, visuals.warnAlpha.to, progress);
      fillArea(graphics, area, { color, alpha });
    },
    flash({ graphics, area, color }, progress) {
      fillArea(graphics, area, { color, alpha: visuals.flashAlpha * (1 - progress) });
    },
    zone({ graphics, area, color }) {
      fillArea(graphics, area, { color, alpha: visuals.zoneAlpha });
      strokeArea(graphics, area, { color, alpha: visuals.zoneAlpha, lineWidth });
    },
    wave({ graphics, area, color, motion, decor, totalMs, remainingMs }) {
      const front = waveFront(area, motion, totalMs - remainingMs);
      if (!front) return;
      fillRingBand(graphics, area, front, { color, alpha: visuals.flashAlpha });
      decor.moveTo((front.inner + front.outer) / 2);
    },
  };
}
