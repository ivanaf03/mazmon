import { FILLS } from '../ui/theme.js';

const ICON_PATTERNS = {
  burn: ['..#..', '.##..', '.###.', '#####', '.###.'],
  toxin: ['..#..', '.###.', '#.#.#', '#####', '.#.#.'],
  slow: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
  freeze: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  stun: ['..#..', '.###.', '#####', '.###.', '..#..'],
  paralyze: ['...#.', '..#..', '.###.', '..#..', '.#...'],
  weaken: ['..#..', '..#..', '#.#.#', '.###.', '..#..'],
  rend: ['#.#.#', '#.#.#', '.#.#.', '.#.#.', '#.#.#'],
  webbed: ['#.#.#', '.#.#.', '#.#.#', '.#.#.', '#.#.#'],
  rage: ['..#..', '.###.', '#.#.#', '..#..', '..#..'],
  haste: ['#.#..', '.#.#.', '..#.#', '.#.#.', '#.#..'],
  barrier: ['#####', '#...#', '#...#', '.#.#.', '..#..'],
};

const STATUS_IDS = Object.keys(ICON_PATTERNS);
const BORDER = 1;
const PIXEL = 1;
const FILLED = '#';
const BACKDROP_COLOR = FILLS.statusBackdrop;
const ICON_DEPTH = 1050;
const FAINTEST_STACK = 0.4;

function textureKeyFor(statusId) {
  return `status-${statusId}`;
}

function drawPattern(graphics, pattern, color) {
  graphics.fillStyle(color);
  pattern.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === FILLED) graphics.fillRect(x + BORDER, y + BORDER, PIXEL, PIXEL);
    });
  });
}

function iconAlpha({ stacks, maxStacks }) {
  if (maxStacks === undefined) return 1;
  return FAINTEST_STACK + ((1 - FAINTEST_STACK) * stacks) / maxStacks;
}

export function createStatusTextures(scene, colors) {
  for (const [statusId, pattern] of Object.entries(ICON_PATTERNS)) {
    const key = textureKeyFor(statusId);
    if (scene.textures.exists(key)) continue;
    const size = pattern.length + BORDER * 2;
    const graphics = scene.make.graphics({});
    graphics.fillStyle(BACKDROP_COLOR).fillRect(0, 0, size, size);
    drawPattern(graphics, pattern, colors[statusId]);
    graphics.generateTexture(key, size, size);
    graphics.destroy();
  }
}

export function createStatusIcons(scene, { spacing, gap }) {
  const images = new Map(
    STATUS_IDS.map((statusId) => [
      statusId,
      scene.add.image(0, 0, textureKeyFor(statusId)).setDepth(ICON_DEPTH).setVisible(false),
    ]),
  );

  function hide() {
    images.forEach((image) => image.setVisible(false));
  }

  function update(actor, statuses) {
    const shown = STATUS_IDS.filter((statusId) => statuses[statusId]);
    const startX = actor.x - ((shown.length - 1) * spacing) / 2;
    hide();
    shown.forEach((statusId, index) => {
      images
        .get(statusId)
        .setPosition(startX + index * spacing, actor.headY() - gap)
        .setAlpha(iconAlpha(statuses[statusId]))
        .setVisible(true);
    });
  }

  return { update, hide };
}
