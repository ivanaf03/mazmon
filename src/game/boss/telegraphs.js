import { DEPTHS, DURATIONS } from '../ui/theme.js';
import { drawShotMarks } from './areaDrawing.js';
import { createSkinPool, hasSkin } from './areaSkins.js';
import { createFlatMarks } from './flatMarks.js';
import { createSkinnedMarks } from './skinnedMarks.js';

const FLAT_DEPTH = DEPTHS.warnings;
const MARK_KINDS = Object.freeze({
  warning: 'warning',
  flash: 'flash',
  zone: 'zone',
  wave: 'wave',
  shots: 'shots',
});

const NOTHING = () => null;
const UNSHOWN = Object.freeze({ release() {} });

export function createTelegraphs(scene, { visuals, lineWidth, hurtRadius, motifs }) {
  const { telegraphPool: size } = visuals;
  const skins = createSkinPool(scene, { size, depth: DEPTHS.floorMarks });
  const charges = createSkinPool(scene, { size, depth: DEPTHS.floorMarks });
  const entries = Array.from({ length: size }, (unused, index) => ({
    graphics: scene.add.graphics().setVisible(false),
    skin: skins[index],
    charge: charges[index],
    remainingMs: 0,
    decor: null,
    showing: null,
  }));
  const flat = createFlatMarks({ visuals, lineWidth });
  const skinned = createSkinnedMarks({ skinned: visuals.skinned, lineWidth });

  function drawShots({ graphics, area, color }) {
    const marks = { launches: area, length: visuals.shotMarkLength, innerRadius: hurtRadius };
    drawShotMarks(graphics, marks, { color, alpha: visuals.outlineAlpha, lineWidth });
  }

  function drawerOf(kind, type) {
    if (kind === MARK_KINDS.shots) return drawShots;
    return (hasSkin(scene, type) ? skinned : flat)[kind];
  }

  function redraw(entry) {
    entry.graphics.clear();
    entry.draw(entry, 1 - entry.remainingMs / entry.totalMs);
  }

  function show(kind, { area, color, type, durationMs, motion = null, decorate = NOTHING }) {
    const entry = entries.find((candidate) => candidate.remainingMs <= 0);
    if (!entry) return UNSHOWN;
    const draw = drawerOf(kind, type);
    const showing = { release: () => entry.showing === showing && hide(entry) };
    const isOnFloor = draw === skinned[kind];
    Object.assign(entry, {
      draw,
      area,
      color,
      type,
      motion,
      remainingMs: durationMs,
      totalMs: durationMs,
      decor: decorate(),
      showing,
    });
    entry.graphics.setDepth(isOnFloor ? DEPTHS.floorMarks : FLAT_DEPTH).setVisible(true);
    redraw(entry);
    return showing;
  }

  function hide(entry) {
    entry.remainingMs = 0;
    entry.showing = null;
    entry.graphics.clear().setVisible(false);
    entry.skin.hide();
    entry.charge.hide();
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
    warn: (area, { color, type }, durationMs) =>
      show(MARK_KINDS.warning, { area, color, type, durationMs }),
    flash(area, { color, type }) {
      const durationMs = hasSkin(scene, type) ? DURATIONS.medium : visuals.flashMs;
      motifs.strike(type, area);
      return show(MARK_KINDS.flash, { area, color, type, durationMs });
    },
    zone: (area, { color, type }, durationMs) =>
      show(MARK_KINDS.zone, {
        area,
        color,
        type,
        durationMs,
        decorate: () => motifs.linger(type, area),
      }),
    wave: (ring, { color, type }, { motion, durationMs }) =>
      show(MARK_KINDS.wave, {
        area: ring,
        color,
        type,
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
