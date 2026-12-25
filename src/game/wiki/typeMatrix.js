import Phaser from 'phaser';
import { matchupOf } from '../../core/combat/effectiveness.js';
import { FILLS, TEXT_STYLES } from '../ui/style.js';
import { createTypeChip, typeFillOf } from '../ui/typeChip.js';

const LAYOUT = {
  labelWidth: 60,
  labelGap: 2,
  cellSize: 12,
  cellInset: 1,
  frameWidth: 1,
  legendGap: 4,
  legendSwatch: 8,
  legendLabelGap: 3,
  legendSpacing: 10,
};
const LEGEND_ORDER = ['effective', 'neutral', 'resisted'];

function createGeometry(x, y, count) {
  const { labelWidth, labelGap, cellSize } = LAYOUT;
  const gridX = x + labelWidth + labelGap;
  const gridY = y + cellSize;
  return {
    count,
    cellX: (column) => gridX + column * cellSize,
    cellY: (row) => gridY + row * cellSize,
    width: labelWidth + labelGap + count * cellSize,
    bottom: gridY + count * cellSize,
  };
}

function addSquare(scene, position, fill, onHover) {
  const { cellSize, cellInset } = LAYOUT;
  const side = cellSize - cellInset * 2;
  return scene.add
    .rectangle(position.x + cellInset, position.y + cellInset, side, side, fill)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onHover);
}

function addRowLabel(scene, config) {
  const { x, y, typeChart, typeId, onHover } = config;
  const { labelWidth, cellSize, cellInset } = LAYOUT;
  const chip = createTypeChip(scene, {
    x,
    y: y + cellInset,
    width: labelWidth,
    height: cellSize - cellInset * 2,
  });
  chip.show(typeChart, typeId);
  chip.box
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onHover);
}

function addLegend(scene, { x, y, legendText }) {
  const { legendSwatch, legendLabelGap, legendSpacing } = LAYOUT;
  let itemX = x;
  for (const matchup of LEGEND_ORDER) {
    scene.add.rectangle(itemX, y, legendSwatch, legendSwatch, FILLS.matchups[matchup]).setOrigin(0);
    const labelX = itemX + legendSwatch + legendLabelGap;
    const label = scene.add.text(
      labelX,
      y + legendSwatch / 2,
      legendText[matchup],
      TEXT_STYLES.muted,
    );
    label.setOrigin(0, 0.5);
    itemX = labelX + label.width + legendSpacing;
  }
}

function addFrames(scene, x, y, geometry) {
  const { cellSize, frameWidth } = LAYOUT;
  const rowFrame = scene.add.rectangle(x, 0, geometry.width, cellSize).setOrigin(0);
  const columnFrame = scene.add.rectangle(0, y, cellSize, geometry.bottom - y).setOrigin(0);
  rowFrame.setStrokeStyle(frameWidth, FILLS.selection);
  columnFrame.setStrokeStyle(frameWidth, FILLS.selection);
  return { rowFrame, columnFrame };
}

function addCells(scene, layout, hover) {
  const { x, y, typeChart, typeIds, geometry, matchups } = layout;
  typeIds.forEach((defender, column) => {
    const fill = typeFillOf(typeChart, defender);
    addSquare(scene, { x: geometry.cellX(column), y }, fill, () => hover(null, column));
  });
  typeIds.forEach((attacker, row) => {
    const rowY = geometry.cellY(row);
    addRowLabel(scene, {
      x,
      y: rowY,
      typeChart,
      typeId: attacker,
      onHover: () => hover(row, null),
    });
    typeIds.forEach((defender, column) => {
      const fill = FILLS.matchups[matchups[row][column]];
      addSquare(scene, { x: geometry.cellX(column), y: rowY }, fill, () => hover(row, column));
    });
  });
}

export function createTypeMatrix(scene, config) {
  const { x, y, typeChart, legendText, onSelect } = config;
  const typeIds = Object.keys(typeChart);
  const geometry = createGeometry(x, y, typeIds.length);
  const selection = { row: 0, column: 0 };
  const matchups = typeIds.map((attacker) =>
    typeIds.map((defender) => matchupOf(typeChart, attacker, [defender])),
  );
  const hover = (row, column) => select(row ?? selection.row, column ?? selection.column);
  addCells(scene, { x, y, typeChart, typeIds, geometry, matchups }, hover);
  addLegend(scene, { x, y: geometry.bottom + LAYOUT.legendGap, legendText });
  const { rowFrame, columnFrame } = addFrames(scene, x, y, geometry);

  function select(row, column) {
    selection.row = Phaser.Math.Wrap(row, 0, typeIds.length);
    selection.column = Phaser.Math.Wrap(column, 0, typeIds.length);
    rowFrame.setY(geometry.cellY(selection.row));
    columnFrame.setX(geometry.cellX(selection.column));
    onSelect({
      attacker: typeIds[selection.row],
      defender: typeIds[selection.column],
      matchup: matchups[selection.row][selection.column],
    });
  }

  select(selection.row, selection.column);
  return {
    move: (rowDelta, columnDelta) =>
      select(selection.row + rowDelta, selection.column + columnDelta),
  };
}
