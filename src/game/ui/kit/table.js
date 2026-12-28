import Phaser from 'phaser';
import { listenNavigation } from '../../../platform/input.js';
import { FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { createPanel } from './panel.js';

const HEADER_HEIGHT = 18;
const ROW_HEIGHT = 14;
const STEP = 1;

function addHeader(scene, { area, columns }) {
  columns.forEach(({ x, label }) =>
    scene.add.text(area.x + x, area.y + SPACING.tiny, label, TEXT_STYLES.accent),
  );
  scene.add.rectangle(area.x, area.y + HEADER_HEIGHT, area.width, 1, FILLS.divider).setOrigin(0);
}

function createRows(scene, { area, columns, visibleRows }) {
  const top = area.y + HEADER_HEIGHT + SPACING.tiny;
  return Array.from({ length: visibleRows }, (unused, index) =>
    columns.map(({ x }) =>
      scene.add.text(area.x + x, top + index * ROW_HEIGHT, '', TEXT_STYLES.body),
    ),
  );
}

export function createTable(scene, config) {
  const { area, columns, entries, visibleRows } = config;
  createPanel(scene, area);
  addHeader(scene, config);
  const rows = createRows(scene, config);
  let first = 0;

  function render() {
    rows.forEach((cells, index) => {
      const entry = entries[first + index];
      cells.forEach((cell, columnIndex) => {
        const { key } = columns[columnIndex];
        cell.setText(entry?.cells[key] ?? '');
        cell.setColor(entry?.colors[key] ?? TEXT_STYLES.body.color);
      });
    });
  }

  function scrollBy(step) {
    const lastFirst = Math.max(0, entries.length - visibleRows);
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
