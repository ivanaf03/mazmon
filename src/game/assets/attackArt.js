import { ATTACK_ART_FILES } from '../attacks/art/files.js';
import {
  MOTIF_CELL,
  MOTIF_COLUMNS,
  MOTIF_FRAMES,
  MOTIF_TYPES,
} from '../attacks/art/motifGeometry.js';
import { ELEMENT_TYPES, ERUPTION, ERUPTION_COLUMNS } from '../attacks/art/elementGeometry.js';
import { SHOT_TEXTURE } from '../attacks/art/shotArt.js';
import { SHOT_SHEET } from '../attacks/art/shotGeometry.js';
import { SLASH } from '../attacks/art/slashGeometry.js';
import { TURNS } from '../attacks/art/turns.js';
import { DURATIONS } from '../ui/theme.js';

export const MOTIF_TEXTURE = 'attack-motifs';
export const ELEMENT_TEXTURE = 'attack-elements';
export const ERUPTION_TEXTURE = 'attack-eruptions';
export const SLASH_TEXTURE = 'attack-slash';

const FOREVER = -1;

export const motifBurst = (type) => `${MOTIF_TEXTURE}-${type}-burst`;
export const motifLoop = (type) => `${MOTIF_TEXTURE}-${type}-loop`;
export const eruptionBurst = (type) => `${ERUPTION_TEXTURE}-${type}-burst`;
export const eruptionLoop = (type) => `${ERUPTION_TEXTURE}-${type}-loop`;
export const slashAnimation = (turn) => `${SLASH_TEXTURE}-${turn}`;

export function queueAttackArt(load) {
  load.image(SHOT_TEXTURE, ATTACK_ART_FILES.shots);
  load.spritesheet(MOTIF_TEXTURE, ATTACK_ART_FILES.motifs, {
    frameWidth: MOTIF_CELL.width,
    frameHeight: MOTIF_CELL.height,
  });
  load.image(ELEMENT_TEXTURE, ATTACK_ART_FILES.elements);
  load.spritesheet(ERUPTION_TEXTURE, ATTACK_ART_FILES.eruptions, {
    frameWidth: ERUPTION.cell.width,
    frameHeight: ERUPTION.cell.height,
  });
  load.spritesheet(SLASH_TEXTURE, ATTACK_ART_FILES.slash, {
    frameWidth: SLASH.cell,
    frameHeight: SLASH.cell,
  });
}

function addAnimation(
  anims,
  { key, texture, start, count, repeat = 0, duration = DURATIONS.medium },
) {
  anims.create({
    key,
    frames: anims.generateFrameNumbers(texture, { start, end: start + count - 1 }),
    duration,
    repeat,
  });
}

function registerMotifs(anims) {
  MOTIF_TYPES.forEach((type, row) => {
    const start = row * MOTIF_COLUMNS;
    const { burst, loop } = MOTIF_FRAMES;
    const texture = MOTIF_TEXTURE;
    addAnimation(anims, { key: motifBurst(type), texture, start, count: burst });
    addAnimation(anims, {
      key: motifLoop(type),
      texture,
      start: start + burst,
      count: loop,
      repeat: FOREVER,
    });
  });
}

function registerEruptions(anims) {
  const texture = ERUPTION_TEXTURE;
  const duration = DURATIONS.slow;
  ELEMENT_TYPES.forEach((type, row) => {
    const start = row * ERUPTION_COLUMNS;
    const { burst, loop } = ERUPTION;
    addAnimation(anims, { key: eruptionBurst(type), texture, start, count: burst, duration });
    addAnimation(anims, {
      key: eruptionLoop(type),
      texture,
      start: start + burst,
      count: loop,
      duration,
      repeat: FOREVER,
    });
  });
}

function registerSlashes(anims) {
  for (let turn = 0; turn < TURNS; turn += 1) {
    addAnimation(anims, {
      key: slashAnimation(turn),
      texture: SLASH_TEXTURE,
      start: turn * SLASH.frames,
      count: SLASH.frames,
    });
  }
}

export function registerAttackArt({ textures, anims }) {
  const shots = textures.get(SHOT_TEXTURE);
  SHOT_SHEET.cells.forEach(({ name, x, y, width, height }) =>
    shots.add(name, 0, x, y, width, height),
  );
  registerMotifs(anims);
  registerEruptions(anims);
  registerSlashes(anims);
}
