import { waveFront } from '../../core/combat/boss/areas.js';
import { ELEMENT_CELLS } from '../attacks/art/elementGeometry.js';
import { ATTACK_ART } from '../ui/theme.js';
import { strokeArea } from './areaDrawing.js';
import { grownArea, patchesOf, ringPatches } from './areaPatches.js';
import { bodyColumn } from './areaSkins.js';

const FULL = 1;

export function createSkinnedMarks({ skinned, lineWidth }) {
  const { warnAlpha, chargeAlpha, rimAlpha, zoneFadeMs, frameMs } = skinned;
  const elapsedOf = ({ totalMs, remainingMs }) => totalMs - remainingMs;

  function rim({ graphics, type }, area) {
    strokeArea(graphics, area, { color: ATTACK_ART[type].light, alpha: rimAlpha, lineWidth });
  }

  function paintBody(entry, patches, alpha = FULL) {
    const column = bodyColumn(elapsedOf(entry), frameMs);
    entry.skin.paint(patches, { type: entry.type, column, alpha });
  }

  return {
    warning(entry, progress) {
      const { area, type, skin } = entry;
      skin.paint(patchesOf(area), {
        type,
        column: ELEMENT_CELLS.warning,
        alpha: warnAlpha.from + (warnAlpha.to - warnAlpha.from) * progress,
      });
      entry.charge.paint(patchesOf(grownArea(area, progress)), {
        type,
        column: bodyColumn(elapsedOf(entry), frameMs),
        alpha: chargeAlpha,
      });
      rim(entry, area);
    },
    flash(entry, progress) {
      paintBody(entry, patchesOf(entry.area), FULL - progress);
    },
    zone(entry) {
      const fading = Math.min(FULL, entry.remainingMs / zoneFadeMs);
      paintBody(entry, patchesOf(entry.area), warnAlpha.to + (FULL - warnAlpha.to) * fading);
      rim(entry, entry.area);
    },
    wave(entry) {
      const { area, motion, decor } = entry;
      const front = waveFront(area, motion, elapsedOf(entry));
      if (!front) return;
      paintBody(entry, ringPatches(area, front));
      rim(entry, { ...area, innerRadius: front.inner, outerRadius: front.outer });
      decor.moveTo((front.inner + front.outer) / 2);
    },
  };
}
