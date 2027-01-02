import { CAPSULE_ART as ART } from '../../src/game/ui/theme.js';
import {
  HELP_ICONS,
  HELP_ICON_SIZE,
  MINI_MACHINE,
} from '../../src/game/capsule/machineGeometry.js';
import {
  createCanvas,
  fillEllipse,
  fillRect,
  line,
  outline,
  litTone,
  paste,
  shadeRect,
} from './pixelCanvas.js';

const MINI_BALLS = [7, 12, 17];

function drawMiniRoof(canvas) {
  for (let y = 1; y < 6; y += 1) {
    const inset = 6 - y;
    fillRect(
      canvas,
      { x: inset, y, width: MINI_MACHINE.width - inset * 2, height: 1 },
      y === 1 ? ART.roof.light : ART.roof.mid,
    );
  }
  fillRect(canvas, { x: 2, y: 6, width: MINI_MACHINE.width - 4, height: 1 }, ART.brass.light);
}

function drawMiniGlass(canvas, lit) {
  fillRect(canvas, { x: 4, y: 7, width: MINI_MACHINE.width - 8, height: 9 }, ART.glass.mid);
  MINI_BALLS.forEach((x) => {
    fillRect(canvas, { x, y: 12, width: 3, height: 2 }, ART.ball.kinds.poke.mid);
    fillRect(canvas, { x, y: 14, width: 3, height: 1 }, ART.ball.shell.mid);
    canvas.set(x + 1, 14, lit ? ART.ball.button.lit : ART.ball.band);
  });
  canvas.set(5, 8, ART.glass.shine);
}

function drawMiniBody(canvas, lit) {
  shadeRect(canvas, { x: 3, y: 16, width: MINI_MACHINE.width - 6, height: 14 }, ART.violet);
  const eye = lit ? ART.gem.light : ART.gem.dark;
  [9, 15].forEach((x) => fillRect(canvas, { x, y: 19, width: 2, height: 1 }, eye));
  fillRect(canvas, { x: 9, y: 22, width: 8, height: 1 }, ART.mouth.teeth);
  fillRect(canvas, { x: 10, y: 25, width: 6, height: 3 }, ART.glass.dark);
  canvas.set(19, 25, lit ? ART.coin.mid : ART.outline);
  [5, MINI_MACHINE.width - 8].forEach((x) =>
    fillRect(canvas, { x, y: 30, width: 3, height: 2 }, ART.brass.mid),
  );
}

function drawMiniFrame(lit) {
  const canvas = createCanvas(MINI_MACHINE.width, MINI_MACHINE.height);
  drawMiniRoof(canvas);
  drawMiniGlass(canvas, lit);
  drawMiniBody(canvas, lit);
  return outline(canvas, ART.outline);
}

export function drawMiniMachine() {
  const sheet = createCanvas(MINI_MACHINE.width * MINI_MACHINE.frames, MINI_MACHINE.height);
  [false, true].forEach((lit, index) =>
    paste(sheet, drawMiniFrame(lit), { x: index * MINI_MACHINE.width }),
  );
  return sheet;
}

const CENTER = HELP_ICON_SIZE / 2;

function shadedDisc(canvas, { x, y, radius }, tones) {
  fillEllipse(canvas, { x, y, radiusX: radius }, (px, py, nx, ny) => {
    const tone = nx + ny < -0.4 ? tones.light : tones.mid;
    canvas.set(px, py, nx + ny > 0.6 ? tones.dark : tone);
  });
}

const ICON_PAINTERS = {
  coin(canvas) {
    shadedDisc(canvas, { x: CENTER, y: CENTER, radius: 5 }, ART.coin);
    fillRect(canvas, { x: CENTER, y: CENTER - 2, width: 1, height: 5 }, ART.coin.dark);
  },
  crank(canvas) {
    fillRect(canvas, { x: 4, y: 7, width: 8, height: 2 }, ART.steel.mid);
    shadedDisc(canvas, { x: 4, y: 8, radius: 2 }, ART.brass);
    shadedDisc(canvas, { x: 12, y: 8, radius: 2 }, ART.gem);
  },
  ball(canvas) {
    fillEllipse(canvas, { x: CENTER, y: CENTER, radiusX: 5 }, (px, py, nx, ny) => {
      if (py === CENTER) canvas.set(px, py, ART.ball.band);
      else canvas.set(px, py, litTone(py < CENTER ? ART.ball.kinds.poke : ART.ball.shell, nx, ny));
    });
    canvas.set(CENTER, CENTER, ART.ball.button.lit);
  },
  collection(canvas) {
    const points = [
      [8, 2],
      [10, 6],
      [14, 6],
      [11, 9],
      [12, 13],
      [8, 11],
      [4, 13],
      [5, 9],
      [2, 6],
      [6, 6],
    ];
    points.forEach(([x, y], index) => {
      const [nextX, nextY] = points[(index + 1) % points.length];
      line(canvas, { x, y }, { x: nextX, y: nextY }, ART.brass.light);
    });
    fillRect(canvas, { x: 6, y: 6, width: 5, height: 5 }, ART.brass.mid);
  },
  earn(canvas) {
    [
      { x: 5, y: 11 },
      { x: 11, y: 11 },
      { x: 8, y: 5 },
    ].forEach((spot) => shadedDisc(canvas, { ...spot, radius: 3 }, ART.coin));
  },
  done(canvas) {
    shadeRect(canvas, { x: 3, y: 3, width: 10, height: 10 }, ART.violet);
    line(canvas, { x: 5, y: 8 }, { x: 7, y: 10 }, ART.gem.light);
    line(canvas, { x: 7, y: 10 }, { x: 11, y: 5 }, ART.gem.light);
  },
};

export function drawHelpIcons() {
  const sheet = createCanvas(HELP_ICON_SIZE * HELP_ICONS.length, HELP_ICON_SIZE);
  HELP_ICONS.forEach((name, index) => {
    const icon = createCanvas(HELP_ICON_SIZE, HELP_ICON_SIZE);
    ICON_PAINTERS[name](icon);
    paste(sheet, outline(icon, ART.outline), { x: index * HELP_ICON_SIZE });
  });
  return sheet;
}
