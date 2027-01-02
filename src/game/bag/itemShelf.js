import Phaser from 'phaser';
import { playMove } from '../audio/interfaceSound.js';
import { createCell } from '../ui/kit/cell.js';
import { makeDraggable } from '../ui/kit/drag.js';
import { onClick } from '../ui/kit/click.js';
import { listenScroll } from '../ui/kit/scroll.js';
import { createScrollbar } from '../ui/kit/scrollbar.js';
import { isVerticalSwipe } from '../ui/kit/swipe.js';
import { usesLargerText } from '../ui/largerText.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const CELL = { width: 32, height: 30, gap: 2 };
const HEADER = { height: 13, lineGap: 4, largerTextRise: 4 };
const SCROLLBAR = { width: 3, gap: 3 };
const NOTHING = -1;

function chunk(list, size) {
  return Array.from({ length: Math.ceil(list.length / size) }, (unused, index) =>
    list.slice(index * size, (index + 1) * size),
  );
}

function linesOf(sections, columns) {
  let nextIndex = 0;
  return sections.flatMap((section) => {
    const indexes = section.items.map(() => nextIndex++);
    const rows = chunk(indexes, columns).map((row) => ({
      height: CELL.height + CELL.gap,
      indexes: row,
    }));
    return section.title === null ? rows : [{ height: HEADER.height, section }, ...rows];
  });
}

function countFitting(lines, height) {
  let used = 0;
  const overflow = lines.findIndex((line) => {
    used += line.height;
    return used - CELL.gap > height;
  });
  if (overflow === NOTHING) return lines.length;
  return lines[overflow - 1]?.section ? overflow - 1 : overflow;
}

function createHeader(scene, { x, width, section }) {
  const color = section.color ?? FILLS.frame;
  const rise = usesLargerText(scene) ? HEADER.largerTextRise : 0;
  const mark = scene.add.rectangle(x, 0, SPACING.small, SPACING.medium, color).setOrigin(0);
  const label = scene.add.text(x + SPACING.medium, 0, section.title, TEXT_STYLES.muted);
  const lineX = label.x + label.width + HEADER.lineGap;
  const line = scene.add
    .rectangle(lineX, 0, x + width - lineX, SPACING.hairline, FILLS.divider)
    .setOrigin(0);
  const parts = [mark, label, line];
  return {
    parts,
    placeAt(y) {
      mark.setY(y + SPACING.tiny);
      label.setY(y - SPACING.tiny - rise);
      line.setY(y + HEADER.height / 2);
    },
    setVisible: (visible) => parts.forEach((part) => part.setVisible(visible)),
  };
}

function createItemCell(scene, item, { x, onHover, onPick }) {
  const cell = createCell(scene, { x, y: 0, width: CELL.width, height: CELL.height });
  cell.box
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover(true))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => onHover(false));
  onClick(cell.box, onPick);
  const image = scene.add.image(x + CELL.width / 2, 0, item.textureKey);
  const count = scene.add
    .text(x + CELL.width - SPACING.hairline, 0, item.count > 1 ? item.count : '', TEXT_STYLES.chip)
    .setOrigin(1);
  return {
    box: cell.box,
    parts: [...cell.parts, image, count],
    show: cell.show,
    placeAt(y) {
      cell.placeAt(y);
      image.setY(y + CELL.height / 2);
      count.setY(y + CELL.height + SPACING.tiny);
    },
    setVisible: (visible) => [cell, image, count].forEach((part) => part.setVisible(visible)),
  };
}

export function createItemShelf(scene, config) {
  const { x, y, height, columns, sections, dropTargets, onFocus, onPreview, onGive } = config;
  const width = columns * (CELL.width + CELL.gap) - CELL.gap;
  const items = sections.flatMap((section) => section.items);
  const lines = linesOf(sections, columns);
  const rows = lines.filter(({ indexes }) => indexes).map(({ indexes }) => indexes);
  const headers = new Map(
    lines
      .filter(({ section }) => section)
      .map((line) => [line, createHeader(scene, { x, width, section: line.section })]),
  );
  const cells = items.map((item, index) => {
    const column = rows.find((row) => row.includes(index)).indexOf(index);
    return createItemCell(scene, item, {
      x: x + column * (CELL.width + CELL.gap),
      onHover: (isOver) => hover(isOver ? index : NOTHING),
      onPick: () => focus(index),
    });
  });
  const fromTheEnd = countFitting(lines.toReversed(), height);
  const lastFirstLine = lines.length - fromTheEnd;
  const scrollbar = createScrollbar(scene, {
    x: x + width + SCROLLBAR.gap,
    y,
    width: SCROLLBAR.width,
    height,
    visibleRows: fromTheEnd,
    onScroll: scrollTo,
  });
  let firstLine = 0;
  let focused = NOTHING;
  let hovered = NOTHING;

  function partsOf(line) {
    return line.indexes ? line.indexes.map((index) => cells[index]) : [headers.get(line)];
  }

  function scrollTo(line) {
    firstLine = Phaser.Math.Clamp(line, 0, lastFirstLine);
    const lastLine = firstLine + countFitting(lines.slice(firstLine), height);
    let lineY = y;
    lines.forEach((entry, index) => {
      const isVisible = index >= firstLine && index < lastLine;
      partsOf(entry).forEach((part) => {
        part.setVisible(isVisible);
        if (isVisible) part.placeAt(lineY);
      });
      if (isVisible) lineY += entry.height;
    });
    scrollbar.show({ firstRow: firstLine, rowCount: lines.length });
  }

  function reveal(index) {
    const line = lines.findIndex(({ indexes }) => indexes?.includes(index));
    const top = lines[line - 1]?.section ? line - 1 : line;
    if (top < firstLine) scrollTo(top);
    while (line >= firstLine + countFitting(lines.slice(firstLine), height))
      scrollTo(firstLine + 1);
  }

  function draw() {
    cells.forEach((cell, index) =>
      cell.show({
        focused: index === focused,
        hovered: index === hovered,
        color: items[index].color,
      }),
    );
  }

  function preview() {
    const shown = hovered === NOTHING ? focused : hovered;
    if (shown !== NOTHING) onPreview(items[shown]);
  }

  function hover(index) {
    hovered = index;
    draw();
    preview();
  }

  function focus(index) {
    if (index === focused || !items[index]) return;
    playMove(scene);
    focused = index;
    reveal(index);
    draw();
    onFocus(items[index]);
    preview();
  }

  const rowOf = (index) => rows.findIndex((row) => row.includes(index));

  function moveDown(step) {
    const row = rowOf(focused);
    const column = rows[row].indexOf(focused);
    const nextRow = rows[Phaser.Math.Clamp(row + step, 0, rows.length - 1)];
    focus(nextRow[Math.min(column, nextRow.length - 1)]);
  }

  if (dropTargets)
    cells.forEach(({ box }, index) =>
      makeDraggable(scene, box, {
        canDrag: (pointer) => !isVerticalSwipe(pointer),
        ghost: () => ({ textureKey: items[index].textureKey }),
        targetAt: dropTargets.at,
        onStart: () => focus(index),
        onAim: dropTargets.aim,
        onDrop: (target) => {
          if (target !== null) onGive(target);
        },
      }),
    );
  const stopScroll = listenScroll(scene, {
    stepHeight: CELL.height + CELL.gap,
    onScroll: (steps) => scrollTo(firstLine + steps),
  });
  scrollTo(0);
  draw();

  return {
    focus,
    preview,
    current: () => focused,
    move(stepX, stepY) {
      hovered = NOTHING;
      if (stepY !== 0) moveDown(stepY);
      else focus(Phaser.Math.Clamp(focused + stepX, 0, items.length - 1));
    },
    isAtRightEdge() {
      const row = rows[rowOf(focused)];
      return row.indexOf(focused) === row.length - 1;
    },
    isOnFirstRow: () => rowOf(focused) <= 0,
    destroy() {
      stopScroll();
      scrollbar.destroy();
      const parts = [...cells, ...headers.values()].flatMap((entry) => entry.parts);
      parts.forEach((part) => part.destroy());
    },
  };
}
