import { createTypeChip } from '../ui/typeChip.js';
import { fillTemplate } from '../ui/format.js';
import { TEXT_STYLES } from '../ui/style.js';

const ROWS_PER_COLUMN = 9;
const COLUMN_GAP = 8;
const TILE_SIZE = 16;
const TEXT_OFFSET_X = 54;
const LINE_OFFSET = 6;
const CHIP = { width: 62, height: 14, gap: 2 };
const LEFT_MIDDLE = [0, 0.5];

export function biomeTextureKey(environment) {
  return `biome-${environment.id}`;
}

export function biomeEntries(pokedex) {
  const { typeChart } = pokedex;
  const typeIds = Object.keys(typeChart);
  return pokedex
    .allEnvironments()
    .map((environment) => {
      const types = typeIds.filter((type) => typeChart[type].environment === environment.id);
      const count = new Set(types.flatMap((type) => pokedex.pokemonOfType(type))).size;
      return { environment, types, count, order: typeIds.indexOf(types[0]) };
    })
    .filter((entry) => entry.types.length > 0)
    .sort((first, second) => first.order - second.order);
}

function drawPreview(scene, { x, y }, { environment, pieces }) {
  pieces.forEach((piece, index) => {
    scene.add
      .image(x + index * TILE_SIZE, y, biomeTextureKey(environment), piece)
      .setOrigin(0, 0.5);
  });
}

function drawEntry(scene, position, context) {
  const { entry, typeChart, text, layout } = context;
  drawPreview(scene, position, { environment: entry.environment, pieces: layout.previewPieces });
  const { x, y } = position;
  const textX = x + TEXT_OFFSET_X;
  scene.add
    .text(textX, y - LINE_OFFSET, entry.environment.name, TEXT_STYLES.body)
    .setOrigin(...LEFT_MIDDLE);
  const count = fillTemplate(text.wiki.biomes.count, { count: entry.count });
  scene.add.text(textX, y + LINE_OFFSET, count, TEXT_STYLES.muted).setOrigin(...LEFT_MIDDLE);
  entry.types.forEach((type, index) => {
    const chipX = x + layout.columnWidth - (index + 1) * (CHIP.width + CHIP.gap);
    const chip = createTypeChip(scene, { x: chipX, y: y - CHIP.height / 2, ...CHIP });
    chip.show(typeChart, type);
  });
}

export function createBiomeList(
  scene,
  { x, y, columnWidth, rowHeight, pokedex, text, previewPieces },
) {
  const layout = { columnWidth, previewPieces };
  biomeEntries(pokedex).forEach((entry, index) => {
    const column = Math.floor(index / ROWS_PER_COLUMN);
    const row = index % ROWS_PER_COLUMN;
    const position = { x: x + column * (columnWidth + COLUMN_GAP), y: y + row * rowHeight };
    drawEntry(scene, position, { entry, typeChart: pokedex.typeChart, text, layout });
  });
}
