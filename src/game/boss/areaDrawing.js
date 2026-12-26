import { AREA_KINDS } from '../../core/combat/boss/areas.js';
import { pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { outlineLineStyle, underlineStyle } from '../attacks/outline.js';

const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;

function bandCorners({ start, end, width }) {
  const normal = angleBetween(start, end) + QUARTER_TURN;
  const half = width / 2;
  return [
    pointAt(start, normal, half),
    pointAt(end, normal, half),
    pointAt(end, normal, -half),
    pointAt(start, normal, -half),
  ];
}

function ringArc(graphics, ring, { inner, outer }) {
  const middle = (inner + outer) / 2;
  const start = ring.gapAngle + ring.gapHalfAngle;
  const end = ring.gapAngle - ring.gapHalfAngle + FULL_TURN;
  graphics.beginPath();
  graphics.arc(ring.center.x, ring.center.y, middle, start, end);
  graphics.strokePath();
}

export function fillRingBand(graphics, ring, band, { color, alpha }) {
  graphics.lineStyle(band.outer - band.inner, color, alpha);
  ringArc(graphics, ring, band);
  outlineLineStyle(graphics, alpha);
  ringArc(graphics, ring, { inner: band.inner, outer: band.inner });
  ringArc(graphics, ring, { inner: band.outer, outer: band.outer });
}

const FILLERS = {
  circle: (graphics, area) => graphics.fillCircle(area.center.x, area.center.y, area.radius),
  band: (graphics, area) => graphics.fillPoints(bandCorners(area), true),
  sector: (graphics, area) => {
    graphics.slice(
      area.origin.x,
      area.origin.y,
      area.range,
      area.angle - area.halfAngle,
      area.angle + area.halfAngle,
    );
    graphics.fillPath();
  },
};

const STROKERS = {
  circle: (graphics, area) => graphics.strokeCircle(area.center.x, area.center.y, area.radius),
  band: (graphics, area) => graphics.strokePoints(bandCorners(area), true),
  sector: (graphics, area) => {
    graphics.slice(
      area.origin.x,
      area.origin.y,
      area.range,
      area.angle - area.halfAngle,
      area.angle + area.halfAngle,
    );
    graphics.strokePath();
  },
  ring: (graphics, area) => {
    ringArc(graphics, area, { inner: area.innerRadius, outer: area.innerRadius });
    ringArc(graphics, area, { inner: area.outerRadius, outer: area.outerRadius });
  },
};

export function fillArea(graphics, area, style) {
  if (area.kind === AREA_KINDS.ring) {
    fillRingBand(graphics, area, { inner: area.innerRadius, outer: area.outerRadius }, style);
    return;
  }
  graphics.fillStyle(style.color, style.alpha);
  FILLERS[area.kind](graphics, area);
  outlineLineStyle(graphics, style.alpha);
  STROKERS[area.kind](graphics, area);
}

export function strokeArea(graphics, area, { color, alpha, lineWidth }) {
  underlineStyle(graphics, lineWidth, alpha);
  STROKERS[area.kind](graphics, area);
  graphics.lineStyle(lineWidth, color, alpha);
  STROKERS[area.kind](graphics, area);
}

export function drawShotMarks(
  graphics,
  { launches, length, innerRadius },
  { color, alpha, lineWidth },
) {
  const marks = launches.map(({ origin, angle }) => [
    pointAt(origin, angle, innerRadius),
    pointAt(origin, angle, innerRadius + length),
  ]);
  const strokeMarks = () =>
    marks.forEach(([start, end]) => graphics.lineBetween(start.x, start.y, end.x, end.y));
  underlineStyle(graphics, lineWidth, alpha);
  strokeMarks();
  graphics.lineStyle(lineWidth, color, alpha);
  strokeMarks();
}
