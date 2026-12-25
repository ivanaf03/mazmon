import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { fillTemplate, formatDate, formatDuration } from '../ui/format.js';
import { createPanel } from '../ui/kit/panel.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const TABLE = { x: 7, top: 24, width: 466, height: 232, headerHeight: 18, rowHeight: 14 };
const VISIBLE_ROWS = 14;
const COLUMNS = [
  { key: 'result', x: 8 },
  { key: 'floor', x: 120 },
  { key: 'time', x: 170 },
  { key: 'starter', x: 240 },
  { key: 'date', x: 410 },
];
const RESULT_STYLES = {
  victory: TEXT_STYLES.success,
  defeat: TEXT_STYLES.danger,
  abandoned: TEXT_STYLES.muted,
};
const STEP = 1;
const MISSING = '-';

function cellsOf(entry, { text, names }) {
  return {
    result: text.stats.history.results[entry.result],
    floor: String(entry.floor),
    time: formatDuration(entry.elapsedMs),
    starter: names.get(entry.starterId) ?? MISSING,
    date: formatDate(entry.endedAt, text),
  };
}

function addHeader(scene, text) {
  COLUMNS.forEach((column) =>
    scene.add.text(
      TABLE.x + column.x,
      TABLE.top + SPACING.tiny,
      text.stats.history.columns[column.key],
      TEXT_STYLES.accent,
    ),
  );
  scene.add
    .rectangle(TABLE.x, TABLE.top + TABLE.headerHeight, TABLE.width, 1, FILLS.divider)
    .setOrigin(0);
}

function createRows(scene) {
  return Array.from({ length: VISIBLE_ROWS }, (unused, index) => {
    const y = TABLE.top + TABLE.headerHeight + SPACING.tiny + index * TABLE.rowHeight;
    return COLUMNS.map((column) => scene.add.text(TABLE.x + column.x, y, '', TEXT_STYLES.body));
  });
}

export function showHistoryTab(scene, { stats, text, pokedex }) {
  createPanel(scene, TABLE);
  addHeader(scene, text);
  const rows = createRows(scene);
  const names = new Map(pokedex.allPokemon().map((pokemon) => [pokemon.id, pokemon.name]));
  const entries = stats.history.map((entry) => ({
    result: entry.result,
    cells: cellsOf(entry, { text, names }),
  }));
  const countLabel = scene.add
    .text(TABLE.x + TABLE.width, TABLE.top + TABLE.height + SPACING.tiny, '', TEXT_STYLES.muted)
    .setOrigin(1, 0);
  let first = 0;

  function render() {
    rows.forEach((cells, index) => {
      const entry = entries[first + index];
      cells.forEach((cell, columnIndex) => {
        const key = COLUMNS[columnIndex].key;
        cell.setText(entry ? entry.cells[key] : '');
        cell.setColor(
          (key === 'result' && entry ? RESULT_STYLES[entry.result] : TEXT_STYLES.body).color,
        );
      });
    });
    countLabel.setText(fillTemplate(text.stats.history.count, { count: entries.length }));
  }

  function scrollBy(step) {
    const lastFirst = Math.max(0, entries.length - VISIBLE_ROWS);
    first = Phaser.Math.Clamp(first + step, 0, lastFirst);
    render();
  }

  const onWheel = (pointer, currentlyOver, deltaX, deltaY) => scrollBy(Math.sign(deltaY));
  scene.input.on(Phaser.Input.Events.POINTER_WHEEL, onWheel);
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    up: () => scrollBy(-STEP),
    down: () => scrollBy(STEP),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    stopNavigation();
    scene.input.off(Phaser.Input.Events.POINTER_WHEEL, onWheel);
  });
  render();
}
