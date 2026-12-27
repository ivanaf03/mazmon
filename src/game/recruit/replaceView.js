import Phaser from 'phaser';
import { fillTemplate } from '../ui/format.js';
import { drawPanel } from '../ui/kit/panel.js';
import { FILLS, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { COLUMN_HEIGHT, createPokemonColumn } from './pokemonColumn.js';

const PANEL = { width: 476, height: 230 };
const TOP = -PANEL.height / 2;
const COLUMN = { width: 64, spacing: 66, headerY: TOP + 24, contentY: TOP + 40 };
const FRAME_HEIGHT = COLUMN_HEIGHT + 20;
const LAYOUT = { titleY: TOP + 4, helpY: TOP + 34 + FRAME_HEIGHT };
const FOCUSED_LINE_WIDTH = 2;
const FRAME_LINE_WIDTH = 1;
const NEWCOMER_COLUMNS = 1;

function columnX(columnIndex, columnCount) {
  return (columnIndex - (columnCount - 1) / 2) * COLUMN.spacing;
}

function createFrame(scene, x, { onPress, onHover }) {
  const frame = scene.add
    .rectangle(x, COLUMN.headerY - 2, COLUMN.width, FRAME_HEIGHT, FILLS.cell)
    .setOrigin(0.5, 0)
    .setStrokeStyle(FRAME_LINE_WIDTH, FILLS.cell);
  if (onPress)
    frame
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, onHover)
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPress);
  return frame;
}

function createEntry(scene, entry, { x, header, onPress, onHover, config }) {
  const frame = createFrame(scene, x, { onPress, onHover });
  const label = scene.add.text(x, COLUMN.headerY, header, TEXT_STYLES.body).setOrigin(0.5, 0);
  const content = createPokemonColumn(scene, {
    entry,
    typeChart: config.typeChart,
    text: config.text,
    compact: true,
  });
  const column = scene.add.container(x, COLUMN.contentY, content);
  return { frame, parts: [frame, label, column] };
}

export function createReplaceView(scene, config) {
  const { newcomer, members, text, onPick } = config;
  const columnCount = members.length + NEWCOMER_COLUMNS;
  const newcomerEntry = createEntry(scene, newcomer, {
    x: columnX(0, columnCount),
    header: text.recruit.newcomer,
    config,
  });
  const memberEntries = members.map((member, index) =>
    createEntry(scene, member, {
      x: columnX(index + NEWCOMER_COLUMNS, columnCount),
      header: fillTemplate(text.run.slotKey, { key: index + 1 }),
      onPress: () => onPick(index),
      onHover: () => focus(index),
      config,
    }),
  );
  const container = scene.add.container(VIEW.width / 2, VIEW.height / 2, [
    drawPanel(scene.add.graphics(), {
      x: -PANEL.width / 2,
      y: TOP,
      width: PANEL.width,
      height: PANEL.height,
    }),
    scene.add.text(0, LAYOUT.titleY, text.recruit.replaceTitle, TEXT_STYLES.body).setOrigin(0.5, 0),
    ...newcomerEntry.parts,
    ...memberEntries.flatMap((entry) => entry.parts),
    scene.add
      .text(
        0,
        LAYOUT.helpY,
        fillTemplate(text.recruit.replaceHelp, { count: members.length }),
        TEXT_STYLES.muted,
      )
      .setOrigin(0.5, 0),
  ]);
  let focused = 0;

  function focus(index) {
    focused = Phaser.Math.Wrap(index, 0, memberEntries.length);
    memberEntries.forEach((entry, entryIndex) =>
      entry.frame.setStrokeStyle(
        entryIndex === focused ? FOCUSED_LINE_WIDTH : FRAME_LINE_WIDTH,
        entryIndex === focused ? FILLS.selection : FILLS.cell,
      ),
    );
  }

  focus(0);
  return {
    container,
    move: (step) => focus(focused + step),
    confirm: () => onPick(focused),
  };
}
