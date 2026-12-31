import Phaser from 'phaser';
import { pokemonNumber } from '../assets/pokemonSprites.js';
import { playMove } from '../audio/interfaceSound.js';
import { onClick } from '../ui/kit/click.js';
import { SLOT_LOOKS, dress, wearLook } from '../ui/kit/skin.js';
import { createScrollbar } from '../ui/kit/scrollbar.js';
import { FILLS, TEXT_STYLES } from '../ui/theme.js';

const PORTRAIT_INSET = 2;
const SELECTION_LINE_WIDTH = 2;
const EMPTY_TEXTURE = '__DEFAULT';
const SCROLLBAR = { width: 3, gap: 1 };
const NUMBER_LABEL = ({ id }) => pokemonNumber(id);

function createCell(scene, position, size, onPress) {
  const background = dress(scene, SLOT_LOOKS.lit, { ...position, width: size, height: size });
  background.setInteractive({ useHandCursor: true });
  onClick(background, onPress);
  const portrait = scene.add
    .image(position.x + PORTRAIT_INSET, position.y + PORTRAIT_INSET, EMPTY_TEXTURE)
    .setOrigin(0)
    .setVisible(false);
  const label = scene.add
    .text(position.x + size / 2, position.y + size / 2, '', TEXT_STYLES.muted)
    .setOrigin(0.5);
  return { background, portrait, label, pokemonId: null };
}

export function createWikiGrid(scene, config) {
  const { x, y, columns, rows, cellSize, portraits, isKnown, emptyMessage, onSelect } = config;
  const { hiddenLabelOf = NUMBER_LABEL } = config;
  let entries = [];
  let firstRow = 0;
  let selected = -1;

  const cellPosition = (cellIndex) => ({
    x: x + (cellIndex % columns) * cellSize,
    y: y + Math.floor(cellIndex / columns) * cellSize,
  });
  const cells = Array.from({ length: columns * rows }, (unused, cellIndex) =>
    createCell(scene, cellPosition(cellIndex), cellSize, () =>
      selectIndex(firstRow * columns + cellIndex),
    ),
  );
  const selectionFrame = scene.add
    .rectangle(0, 0, cellSize - 1, cellSize - 1)
    .setOrigin(0)
    .setStrokeStyle(SELECTION_LINE_WIDTH, FILLS.selection)
    .setVisible(false);
  const emptyText = scene.add
    .text(x + (columns * cellSize) / 2, y + (rows * cellSize) / 2, emptyMessage, TEXT_STYLES.body)
    .setOrigin(0.5)
    .setVisible(false);

  const scrollbar = createScrollbar(scene, {
    x: x + columns * cellSize + SCROLLBAR.gap,
    y,
    width: SCROLLBAR.width,
    height: rows * cellSize,
    visibleRows: rows,
    onScroll: (row) => scrollTo(row),
  });

  function showPortrait(cell, pokemon) {
    portraits.request(pokemon, (textureKey) => {
      if (cell.pokemonId !== pokemon.id) return;
      cell.portrait.setTexture(textureKey).setVisible(true);
    });
  }

  function bindCell(cell, pokemon) {
    cell.pokemonId = pokemon?.id ?? null;
    cell.portrait.setVisible(false);
    cell.label.setVisible(false);
    cell.background.setVisible(Boolean(pokemon));
    if (!pokemon) return;
    if (isKnown(pokemon)) {
      wearLook(cell.background, SLOT_LOOKS.lit);
      showPortrait(cell, pokemon);
      return;
    }
    wearLook(cell.background, SLOT_LOOKS.normal);
    cell.label.setText(hiddenLabelOf(pokemon)).setVisible(true);
  }

  function renderSelection() {
    const cellIndex = selected - firstRow * columns;
    const visible = selected >= 0 && cellIndex >= 0 && cellIndex < cells.length;
    selectionFrame.setVisible(visible);
    if (visible) selectionFrame.setPosition(cellPosition(cellIndex).x, cellPosition(cellIndex).y);
  }

  function render() {
    cells.forEach((cell, cellIndex) => bindCell(cell, entries[firstRow * columns + cellIndex]));
    renderSelection();
    scrollbar.show({ firstRow, rowCount: Math.ceil(entries.length / columns) });
    emptyText.setVisible(entries.length === 0);
  }

  function clampRow(row) {
    const lastFirstRow = Math.max(0, Math.ceil(entries.length / columns) - rows);
    return Phaser.Math.Clamp(row, 0, lastFirstRow);
  }

  function scrollTo(row) {
    const clamped = clampRow(row);
    if (clamped === firstRow) return;
    firstRow = clamped;
    render();
  }

  function revealSelection() {
    const row = Math.floor(selected / columns);
    if (row < firstRow) scrollTo(row);
    if (row >= firstRow + rows) scrollTo(row - rows + 1);
  }

  function selectIndex(index) {
    if (index < 0 || index >= entries.length) return;
    if (index !== selected) playMove(scene);
    selected = index;
    revealSelection();
    renderSelection();
    onSelect(entries[selected]);
  }

  function setEntries(list) {
    const selectedId = entries[selected]?.id;
    entries = list;
    selected =
      list.length === 0
        ? -1
        : Math.max(
            0,
            list.findIndex((pokemon) => pokemon.id === selectedId),
          );
    firstRow = clampRow(Math.floor(Math.max(selected, 0) / columns));
    render();
    onSelect(entries[selected] ?? null);
  }

  return {
    setEntries,
    isOnFirstRow: () => selected < columns,
    scrollBy: (rowDelta) => scrollTo(firstRow + rowDelta),
    moveSelection: (delta) =>
      selectIndex(Phaser.Math.Clamp(selected + delta, 0, entries.length - 1)),
    selectId: (pokemonId) => selectIndex(entries.findIndex((pokemon) => pokemon.id === pokemonId)),
  };
}
