import { bandArea } from '../areas.js';
import { SAFE_MARGIN, lastWaveEnd, strikeStep, waveSteps } from './waves.js';

const ORIENTATIONS = { vertical: 'vertical', horizontal: 'horizontal' };
const GRID = 'grid';

function orientationsOf(settings, wave) {
  if (settings.orientation === GRID) return Object.values(ORIENTATIONS);
  if (settings.orientation !== 'alternate') return [settings.orientation];
  return [wave % 2 === 0 ? ORIENTATIONS.vertical : ORIENTATIONS.horizontal];
}

function axisOf(arena, orientation) {
  if (orientation === ORIENTATIONS.vertical) {
    return { from: arena.left, to: arena.right, crossFrom: arena.top, crossTo: arena.bottom };
  }
  return { from: arena.top, to: arena.bottom, crossFrom: arena.left, crossTo: arena.right };
}

function bandAt(position, axis, { orientation, width }) {
  if (orientation === ORIENTATIONS.vertical) {
    return bandArea({ x: position, y: axis.crossFrom }, { x: position, y: axis.crossTo }, width);
  }
  return bandArea({ x: axis.crossFrom, y: position }, { x: axis.crossTo, y: position }, width);
}

function bandsAcross(arena, { orientation, width, period, offset }) {
  const axis = axisOf(arena, orientation);
  const first = axis.from + (((offset % period) + period) % period) - period;
  const bands = [];
  for (let position = first; position - width / 2 <= axis.to; position += period) {
    if (position + width / 2 >= axis.from)
      bands.push(bandAt(position, axis, { orientation, width }));
  }
  return bands;
}

function plan(settings, situation) {
  const startOffset = situation.roll() * settings.period;
  const offsetFor = (live, wave) =>
    settings.shift > 0 ? startOffset + wave * settings.shift : live.roll() * settings.period;
  const steps = waveSteps(settings, (live, wave) =>
    strikeStep(
      settings.warnMs,
      orientationsOf(settings, wave).flatMap((orientation) =>
        bandsAcross(live.arena, {
          orientation,
          width: settings.width,
          period: settings.period,
          offset: offsetFor(live, wave),
        }),
      ),
      settings.linger ?? null,
    ),
  );
  return { steps, durationMs: lastWaveEnd(settings) };
}

function isEscapable({ orientation, width, period, warnMs }, { hurtRadius, reach }) {
  const detour = orientation === GRID ? Math.SQRT2 : 1;
  const leavesGap = period - width >= 2 * hurtRadius + SAFE_MARGIN;
  return leavesGap && (width / 2 + hurtRadius) * detour <= reach(warnMs);
}

export const bands = { plan, isEscapable };
