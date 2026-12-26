import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import { MACHINE_PARTS as PARTS } from '../../src/game/capsule/machineGeometry.js';
import { createCanvas, fillEllipse, fillRect, outline, shadeEllipse } from './pixelCanvas.js';

const ARM_WIDTH = 4;
const CUE = { from: -0.9, to: 0.7, stepsPerPixel: 2, thickness: 2, head: 4 };

function drawArm(canvas, { center, length }) {
  const top = center - ARM_WIDTH / 2;
  fillRect(canvas, { x: center, y: top, width: length, height: ARM_WIDTH }, ART.steel.mid);
  fillRect(canvas, { x: center, y: top, width: length, height: 1 }, ART.steel.light);
  fillRect(canvas, { x: center, y: top + ARM_WIDTH - 1, width: length, height: 1 }, ART.steel.dark);
}

export function drawCrankArm() {
  const { size, length, hub } = PARTS.crank;
  const canvas = createCanvas(size, size);
  const center = Math.floor(size / 2);
  drawArm(canvas, { center, length });
  shadeEllipse(canvas, { x: center, y: center, radiusX: hub }, ART.brass);
  fillEllipse(canvas, { x: center, y: center, radiusX: 1 }, (x, y) =>
    canvas.set(x, y, ART.brass.dark),
  );
  return outline(canvas, ART.outline);
}

export function drawCrankKnob() {
  const { knob } = PARTS.crank;
  const size = knob * 2 + 3;
  const center = Math.floor(size / 2);
  const canvas = createCanvas(size, size);
  shadeEllipse(canvas, { x: center, y: center, radiusX: knob }, ART.gem);
  fillRect(canvas, { x: center - 2, y: center - 2, width: 2, height: 1 }, ART.light);
  return outline(canvas, ART.outline);
}

function drawCueArc(canvas, { center, reach }) {
  const steps = Math.ceil((CUE.to - CUE.from) * reach * CUE.stepsPerPixel);
  for (let step = 0; step <= steps; step += 1) {
    const angle = CUE.from + ((CUE.to - CUE.from) * step) / steps;
    for (let ring = 0; ring < CUE.thickness; ring += 1) {
      const radius = reach - ring;
      canvas.set(
        center + Math.cos(angle) * radius,
        center + Math.sin(angle) * radius,
        ART.paper.lit.mid,
      );
    }
  }
}

function drawCueHead(canvas, { center, reach }) {
  const middle = reach - (CUE.thickness - 1) / 2;
  for (let step = 0; step <= CUE.head; step += 0.5) {
    const angle = CUE.to + step / reach;
    const half = CUE.head - step;
    for (let offset = -half; offset <= half; offset += 0.5) {
      canvas.set(
        center + Math.cos(angle) * (middle + offset),
        center + Math.sin(angle) * (middle + offset),
        ART.paper.lit.light,
      );
    }
  }
}

export function drawCrankCue() {
  const { reach } = PARTS.crank;
  const size = (reach + CUE.head) * 2 + 3;
  const shape = { center: Math.floor(size / 2), reach };
  const canvas = createCanvas(size, size);
  drawCueArc(canvas, shape);
  drawCueHead(canvas, shape);
  return outline(canvas, ART.outline);
}
