import { waveFront } from '../../core/combat/boss/areas.js';
import { drawShotMarks, fillArea, fillRingBand, strokeArea } from './areaDrawing.js';
import { DEPTHS } from '../ui/theme.js';

const GROUND_DEPTH = DEPTHS.warnings;
const MARK_KINDS = Object.freeze({
  warning: 'warning',
  flash: 'flash',
  zone: 'zone',
  wave: 'wave',
  shots: 'shots',
});

const NOTHING = () => null;

function progressOf(entry) {
  return 1 - entry.remainingMs / entry.totalMs;
}

function lerp(from, to, progress) {
  return from + (to - from) * progress;
}

export function createTelegraphs(scene, { visuals, lineWidth, hurtRadius, motifs }) {
  const entries = Array.from({ length: visuals.telegraphPool }, () => ({
    graphics: scene.add.graphics().setDepth(GROUND_DEPTH).setVisible(false),
    remainingMs: 0,
    decor: null,
  }));

  const DRAWERS = {
    warning(graphics, entry) {
      const alpha = lerp(visuals.warnAlpha.from, visuals.warnAlpha.to, progressOf(entry));
      fillArea(graphics, entry.area, { color: entry.color, alpha });
    },
    flash(graphics, entry) {
      const alpha = visuals.flashAlpha * (1 - progressOf(entry));
      fillArea(graphics, entry.area, { color: entry.color, alpha });
    },
    zone(graphics, entry) {
      fillArea(graphics, entry.area, { color: entry.color, alpha: visuals.zoneAlpha });
      strokeArea(graphics, entry.area, { color: entry.color, alpha: visuals.zoneAlpha, lineWidth });
    },
    wave(graphics, entry) {
      const front = waveFront(entry.area, entry.motion, entry.totalMs - entry.remainingMs);
      if (!front) return;
      fillRingBand(graphics, entry.area, front, { color: entry.color, alpha: visuals.flashAlpha });
      entry.decor.moveTo((front.inner + front.outer) / 2);
    },
    shots(graphics, entry) {
      const marks = {
        launches: entry.area,
        length: visuals.shotMarkLength,
        innerRadius: hurtRadius,
      };
      drawShotMarks(graphics, marks, {
        color: entry.color,
        alpha: visuals.outlineAlpha,
        lineWidth,
      });
    },
  };

  function show(kind, { area, color, durationMs, motion = null, decorate = NOTHING }) {
    const entry = entries.find((candidate) => candidate.remainingMs <= 0);
    if (!entry) return;
    Object.assign(entry, {
      kind,
      area,
      color,
      motion,
      remainingMs: durationMs,
      totalMs: durationMs,
      decor: decorate(),
    });
    entry.graphics.setVisible(true);
    redraw(entry);
  }

  function redraw(entry) {
    entry.graphics.clear();
    DRAWERS[entry.kind](entry.graphics, entry);
  }

  function hide(entry) {
    entry.remainingMs = 0;
    entry.graphics.clear().setVisible(false);
    entry.decor?.release();
    entry.decor = null;
  }

  function update(delta) {
    for (const entry of entries) {
      if (entry.remainingMs <= 0) continue;
      entry.remainingMs -= delta;
      if (entry.remainingMs <= 0) hide(entry);
      else redraw(entry);
    }
  }

  return {
    warn: (area, color, durationMs) => show(MARK_KINDS.warning, { area, color, durationMs }),
    flash(area, { color, type }) {
      show(MARK_KINDS.flash, { area, color, durationMs: visuals.flashMs });
      motifs.burst(type, area);
    },
    zone: (area, { color, type }, durationMs) =>
      show(MARK_KINDS.zone, { area, color, durationMs, decorate: () => motifs.hold(type, area) }),
    wave: (ring, { color, type }, { motion, durationMs }) =>
      show(MARK_KINDS.wave, {
        area: ring,
        color,
        durationMs,
        motion,
        decorate: () => motifs.ride(type, ring),
      }),
    shots: (launches, { color, durationMs }) =>
      show(MARK_KINDS.shots, { area: launches, color, durationMs }),
    update,
    clear: () => entries.filter((entry) => entry.remainingMs > 0).forEach(hide),
  };
}
