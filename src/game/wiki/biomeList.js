import { biomeTextureKey } from '../assets/biomeTiles.js';
import { shrinkText } from '../ui/fitText.js';
import { createTypeChip } from '../ui/typeChip.js';
import { TEXT_STYLES } from '../ui/theme.js';

const ROWS_PER_COLUMN = 9;
const COLUMN_GAP = 8;
const TILE_SIZE = 16;
const TEXT_OFFSET_X = 54;
const LINE_OFFSET = 6;
const CHIP = { width: 62, height: 13 };
const LEFT_MIDDLE = [0, 0.5];

function biomesByType(pokedex) {
  const typeIds = Object.keys(pokedex.typeChart);
  return pokedex
    .poolEnvironments()
    .toSorted(
      (first, second) => typeIds.indexOf(first.types[0]) - typeIds.indexOf(second.types[0]),
    );
}

function drawPreview(scene, { x, y }, { environment, pieces }) {
  pieces.forEach((piece, index) => {
    scene.add
      .image(x + index * TILE_SIZE, y, biomeTextureKey(environment), piece)
      .setOrigin(0, 0.5);
  });
}

function drawEntry(scene, position, context) {
  const { environment, typeChart, text, layout } = context;
  const [mainType, ...kinTypes] = environment.types;
  drawPreview(scene, position, { environment, pieces: layout.previewPieces });
  const { x, y } = position;
  const textX = x + TEXT_OFFSET_X;
  const right = x + layout.columnWidth;
  const addLine = (lineY, content, style) =>
    scene.add.text(textX, lineY, content, style).setOrigin(...LEFT_MIDDLE);
  const name = addLine(y - LINE_OFFSET, environment.name, TEXT_STYLES.body);
  shrinkText(name, { width: right - CHIP.width - textX });
  const kin = kinTypes.map((type) => typeChart[type].name).join(text.listSeparator);
  shrinkText(addLine(y + LINE_OFFSET, kin, TEXT_STYLES.muted), { width: right - textX });
  const chip = createTypeChip(scene, {
    x: right - CHIP.width,
    y: y - LINE_OFFSET - CHIP.height / 2,
    ...CHIP,
  });
  chip.show(typeChart, mainType);
}

export function createBiomeList(
  scene,
  { x, y, columnWidth, rowHeight, pokedex, text, previewPieces },
) {
  const layout = { columnWidth, previewPieces };
  biomesByType(pokedex).forEach((environment, index) => {
    const column = Math.floor(index / ROWS_PER_COLUMN);
    const row = index % ROWS_PER_COLUMN;
    const position = { x: x + column * (columnWidth + COLUMN_GAP), y: y + row * rowHeight };
    drawEntry(scene, position, { environment, typeChart: pokedex.typeChart, text, layout });
  });
}
