import { CAPSULE_TEXTURES, MACHINE_PARTS } from '../src/game/capsule/machineGeometry.js';
import { drawCoin, drawCoinCue, drawCoinDish, drawLargeCoin } from './capsuleArt/coinArt.js';
import { drawCrankArm, drawCrankCue, drawCrankKnob } from './capsuleArt/crankArt.js';
import { drawHelpIcons, drawMiniMachine } from './capsuleArt/iconArt.js';
import { drawLanternSheet, drawLight } from './capsuleArt/lanternArt.js';
import {
  drawEye,
  drawFace,
  drawGear,
  drawPupil,
  drawSlot,
  drawSlotGlow,
  drawTrayFront,
} from './capsuleArt/machineDetails.js';
import { drawBody, drawGlassBack, drawGlassFront, drawRoof } from './capsuleArt/machineLayers.js';
import { writeCanvas } from './capsuleArt/pixelCanvas.js';
import { drawWorkshop } from './capsuleArt/workshopArt.js';

const OUTPUT_FOLDER = `public/${CAPSULE_TEXTURES.folder}`;
const [largeGear, smallGear] = MACHINE_PARTS.gears;

const IMAGES = {
  'glass-back': drawGlassBack,
  roof: drawRoof,
  body: drawBody,
  face: drawFace,
  slot: drawSlot,
  tray: drawTrayFront,
  'glass-front': drawGlassFront,
  'crank-arm': drawCrankArm,
  'crank-knob': drawCrankKnob,
  'crank-cue': drawCrankCue,
  'gear-large': () => drawGear(largeGear),
  'gear-small': () => drawGear(smallGear),
  eye: drawEye,
  pupil: drawPupil,
  'slot-glow': drawSlotGlow,
  coin: drawCoin,
  'coin-large': drawLargeCoin,
  'coin-dish': drawCoinDish,
  'coin-cue': drawCoinCue,
  [CAPSULE_TEXTURES.lantern]: drawLanternSheet,
  [CAPSULE_TEXTURES.light]: drawLight,
  [CAPSULE_TEXTURES.workshop]: drawWorkshop,
  [CAPSULE_TEXTURES.mini]: drawMiniMachine,
  [CAPSULE_TEXTURES.helpIcons]: drawHelpIcons,
};

const expected = [...CAPSULE_TEXTURES.layers, ...CAPSULE_TEXTURES.parts];
const missing = expected.filter((name) => !IMAGES[name]);
if (missing.length > 0) throw new Error(`make-capsule-art: no painter for ${missing.join(', ')}`);

Object.entries(IMAGES).forEach(([name, draw]) =>
  writeCanvas(`${OUTPUT_FOLDER}${name}.png`, draw()),
);
