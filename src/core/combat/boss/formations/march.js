import { bandArea } from '../areas.js';
import { SAFE_MARGIN, inOrder, strikeStep } from './waves.js';

const COIN_FLIP = 0.5;
const SIDES = { one: 'one', both: 'both' };

function axesOf(arena, wave, orientation) {
  const isVertical = orientation === 'vertical' || (orientation === 'alternate' && wave % 2 === 0);
  if (isVertical)
    return { along: [arena.left, arena.right], across: [arena.top, arena.bottom], isVertical };
  return { along: [arena.top, arena.bottom], across: [arena.left, arena.right], isVertical };
}

function rowCount({ along: [from, to] }, { width, sides, safeWidth = 0 }) {
  if (sides === SIDES.both) return Math.floor((to - from - safeWidth) / 2 / width);
  return Math.ceil((to - from) / width);
}

function bandBetween({ isVertical }, position, [from, to], width) {
  const pointOf = (cross) => (isVertical ? { x: position, y: cross } : { x: cross, y: position });
  return bandArea(pointOf(from), pointOf(to), width);
}

function segmentsAround([from, to], gap) {
  if (!gap) return [[from, to]];
  return [
    [from, gap.center - gap.width / 2],
    [gap.center + gap.width / 2, to],
  ].filter(([start, end]) => end > start);
}

function rowPositions({ along: [from, to] }, row, { width, sides }, reversed) {
  const offset = width * (row + COIN_FLIP);
  if (sides === SIDES.both) return [from + offset, to - offset];
  return [reversed ? to - offset : from + offset];
}

function gapNear(live, axes, { gapWidth, gapDrift = 0 }) {
  if (!gapWidth) return null;
  const [from, to] = axes.across;
  const wanted =
    (axes.isVertical ? live.player.y : live.player.x) + (live.roll() * 2 - 1) * gapDrift;
  const half = gapWidth / 2;
  return { center: Math.min(to - half, Math.max(from + half, wanted)), width: gapWidth };
}

function waveOf(settings, wave, situation) {
  const axes = axesOf(situation.arena, wave, settings.orientation);
  const memory = { gap: null, reversed: situation.roll() < COIN_FLIP };
  return Array.from({ length: rowCount(axes, settings) }, (unused, row) => ({
    atMs: wave * settings.intervalMs + row * settings.stepMs,
    build: (live) => {
      if (row === 0) memory.gap = gapNear(live, axes, settings);
      const areas = rowPositions(axes, row, settings, memory.reversed).flatMap((position) =>
        segmentsAround(axes.across, memory.gap).map((segment) =>
          bandBetween(axes, position, segment, settings.width),
        ),
      );
      return strikeStep(settings.warnMs, areas, settings.linger ?? null);
    },
  }));
}

function plan(settings, situation) {
  const waves = Array.from({ length: settings.waves }, (unused, wave) =>
    waveOf(settings, wave, situation),
  );
  const steps = inOrder(waves.flat());
  return { steps, durationMs: steps.at(-1).atMs + settings.warnMs };
}

function isEscapable(settings, { hurtRadius, reach }) {
  const { width, stepMs, warnMs, gapWidth = 0, gapDrift = 0, linger } = settings;
  const crossing = 2 * hurtRadius + SAFE_MARGIN;
  const stepsBack = crossing <= reach(stepMs) && width + hurtRadius <= reach(warnMs);
  const fitsGap = gapWidth >= crossing && gapDrift + gapWidth / 2 <= reach(warnMs);
  return linger ? fitsGap : fitsGap || stepsBack;
}

export const march = { plan, isEscapable };
