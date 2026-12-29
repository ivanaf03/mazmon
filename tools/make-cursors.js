import {
  CURSOR_SCALE,
  CURSOR_STATES,
  CURSOR_TIPS,
  cursorFile,
} from '../src/game/ui/cursorGeometry.js';
import { CURSOR_ART } from '../src/game/ui/theme.js';
import { createCanvas, fillRect, writeCanvas } from './capsuleArt/pixelCanvas.js';
import { PATTERNS, TONES } from './cursorArt/patterns.js';

function drawCursor(pattern, colors) {
  const canvas = createCanvas(pattern[0].length * CURSOR_SCALE, pattern.length * CURSOR_SCALE);
  pattern.forEach((row, y) =>
    [...row].forEach((cell, x) => {
      const tone = TONES[cell];
      if (!tone) return;
      const corner = { x: x * CURSOR_SCALE, y: y * CURSOR_SCALE };
      fillRect(canvas, { ...corner, width: CURSOR_SCALE, height: CURSOR_SCALE }, colors[tone]);
    }),
  );
  return canvas;
}

Object.keys(CURSOR_TIPS).forEach((id) =>
  Object.values(CURSOR_STATES).forEach((state) =>
    writeCanvas(
      `public/${cursorFile(id, state)}`,
      drawCursor(PATTERNS[id], { ...CURSOR_ART.shared, ...CURSOR_ART[id][state] }),
    ),
  ),
);
