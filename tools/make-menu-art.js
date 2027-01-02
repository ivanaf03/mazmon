import { writeFileSync } from 'node:fs';
import { packSheet } from './biomeArt/packSheet.js';
import { drawBall } from './capsuleArt/ballArt.js';
import { createCanvas, writeCanvas } from './capsuleArt/pixelCanvas.js';
import { paintArch } from './menuArt/arch.js';
import { paintDecor, paintVignette } from './menuArt/decor.js';
import { drawEyes, drawSconce } from './menuArt/fixtures.js';
import { drawFurniture } from './menuArt/furniture.js';
import { paintGround, paintRug } from './menuArt/ground.js';
import { HALL } from './menuArt/hallPlan.js';
import { drawIcons } from './menuArt/icons.js';
import { paintColumns, paintWall } from './menuArt/wall.js';
import { drawBoard, drawButtons, drawChain, drawPaper } from './menuArt/woodwork.js';

const FOLDER = 'public/assets/ui/';

function drawHall() {
  const hall = createCanvas(HALL.width, HALL.height);
  [paintWall, paintGround, paintRug, paintColumns, paintArch, paintDecor, paintVignette].forEach(
    (paint) => paint(hall),
  );
  return hall;
}

function drawCellar() {
  const cellar = createCanvas(HALL.width, HALL.height);
  [paintWall, paintGround, paintColumns, paintVignette].forEach((paint) => paint(cellar));
  return cellar;
}

function prefixed(prefix, canvases) {
  return Object.fromEntries(
    Object.entries(canvases).map(([name, canvas]) => [`${prefix}-${name}`, canvas]),
  );
}

function drawFrames() {
  const eyes = Object.entries(drawEyes()).flatMap(([name, [open, half]]) => [
    [`eyes-${name}-open`, open],
    [`eyes-${name}-half`, half],
  ]);
  return {
    board: drawBoard(),
    paper: drawPaper(),
    chain: drawChain(),
    ...drawFurniture(),
    sconce: drawSconce(),
    ...prefixed('button', drawButtons()),
    'sconce-ball': drawBall('poke', 'lit'),
    ...prefixed('icon', drawIcons()),
    ...Object.fromEntries(eyes),
  };
}

function atlasOf(frames, { sheet, places }) {
  const placed = Object.entries(frames).map(([name, canvas]) => {
    const size = { w: canvas.width, h: canvas.height };
    return [
      name,
      {
        frame: { ...places.get(canvas), ...size },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, ...size },
        sourceSize: size,
      },
    ];
  });
  return {
    frames: Object.fromEntries(placed),
    meta: { image: 'kit.png', size: { w: sheet.width, h: sheet.height }, scale: '1' },
  };
}

const frames = drawFrames();
const packed = packSheet(Object.values(frames));
writeCanvas(`${FOLDER}hall.png`, drawHall());
writeCanvas(`${FOLDER}cellar.png`, drawCellar());
writeCanvas(`${FOLDER}kit.png`, packed.sheet);
writeFileSync(`${FOLDER}kit.json`, `${JSON.stringify(atlasOf(frames, packed))}\n`);
