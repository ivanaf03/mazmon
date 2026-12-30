import { NEST_ART_FOLDER } from '../src/game/assets/nestArt.js';
import { writeCanvas } from './capsuleArt/pixelCanvas.js';
import { drawEggs, drawJuiceJar, drawStrawBed } from './nestArt/keepsakeArt.js';
import { drawEmptyShell, drawShuckleShell } from './nestArt/shellArt.js';

const DRAWINGS = {
  straw: drawStrawBed,
  eggs: drawEggs,
  jar: drawJuiceJar,
  shell: drawEmptyShell,
};

Object.entries(DRAWINGS).forEach(([name, draw]) =>
  writeCanvas(`public/${NEST_ART_FOLDER}${name}.png`, draw()),
);
writeCanvas('public/assets/items/shuckle-shell.png', drawShuckleShell());
