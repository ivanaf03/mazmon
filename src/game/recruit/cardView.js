import Phaser from 'phaser';
import { playMove } from '../audio/interfaceSound.js';
import { shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { COLUMN_HEIGHT, createPokemonColumn } from './pokemonColumn.js';

const PANEL = { width: 212, height: 256 };
const TOP = -PANEL.height / 2;
const LAYOUT = {
  rarityY: TOP + 4,
  columnY: TOP + 18,
  attacksY: TOP + 22 + COLUMN_HEIGHT,
  newsY: TOP + 204,
  attacksHeight: 28,
  newsHeight: 18,
  buttonsY: TOP + 231,
  buttonsHeight: 17,
  buttonsSpacing: 90,
  helpY: TOP + 240,
  helpHeight: 14,
  textWidth: 204,
};
const FRAME_LINE_WIDTH = 1;
const RARITY_INSET = 2;
const BUTTON_WIDTH = 80;
const ATTACK_SEPARATOR = ', ';

function colorString(color) {
  return Phaser.Display.Color.IntegerToColor(color).rgba;
}

function collectionLine({ owned, unlockedLeader, text }) {
  if (unlockedLeader)
    return {
      label: fillTemplate(text.recruit.unlocksLeader, unlockedLeader),
      style: TEXT_STYLES.success,
    };
  return { label: owned ? text.recruit.owned : text.recruit.newEntry, style: TEXT_STYLES.muted };
}

function addLine(scene, y, { label, style, ...limits }) {
  return shrinkText(scene.add.text(0, y, label, style).setOrigin(0.5, 0), limits);
}

function createLines(scene, config) {
  const { entry, rarityColor, attackNames, text } = config;
  const width = LAYOUT.textWidth;
  const attacks = {
    label: fillTemplate(text.recruit.attacks, { attacks: attackNames.join(ATTACK_SEPARATOR) }),
    style: { ...TEXT_STYLES.body, align: 'center', wordWrap: { width } },
  };
  const rarity = {
    label: text.rarities[entry.pokemon.rarity],
    style: { ...TEXT_STYLES.body, color: colorString(rarityColor) },
  };
  const help = { label: text.recruit.help, style: TEXT_STYLES.muted };
  return [
    addLine(scene, LAYOUT.rarityY, rarity),
    addLine(scene, LAYOUT.attacksY, { ...attacks, height: LAYOUT.attacksHeight }),
    addLine(scene, LAYOUT.newsY, { ...collectionLine(config), width, height: LAYOUT.newsHeight }),
    addLine(scene, LAYOUT.helpY, { ...help, width, height: LAYOUT.helpHeight }),
  ];
}

export function createCardView(scene, config) {
  const { entry, rarityColor, typeChart, text, choices } = config;
  const area = { x: -PANEL.width / 2, y: TOP, width: PANEL.width, height: PANEL.height };
  const panel = createPanel(scene, area);
  const rarityFrame = scene.add
    .rectangle(0, 0, PANEL.width - RARITY_INSET * 2, PANEL.height - RARITY_INSET * 2)
    .setStrokeStyle(FRAME_LINE_WIDTH, rarityColor);
  const column = scene.add.container(
    0,
    LAYOUT.columnY,
    createPokemonColumn(scene, { entry, typeChart, text }),
  );
  const buttons = choices.map((choice, index) =>
    createButton(scene, {
      x: (index - (choices.length - 1) / 2) * LAYOUT.buttonsSpacing,
      y: LAYOUT.buttonsY,
      width: BUTTON_WIDTH,
      maxHeight: LAYOUT.buttonsHeight,
      label: choice.label,
      onPress: choice.onPress,
      onHover: () => focus(index),
    }),
  );
  const container = scene.add.container(VIEW.width / 2, VIEW.height / 2, [
    panel,
    rarityFrame,
    column,
    ...createLines(scene, config),
    ...buttons.flatMap((button) => button.parts),
  ]);
  let focused = 0;

  function focus(index) {
    const next = Phaser.Math.Wrap(index, 0, buttons.length);
    if (next !== focused) playMove(scene);
    focused = next;
    buttons.forEach((button, buttonIndex) => button.setFocused(buttonIndex === focused));
  }

  focus(0);
  return {
    container,
    move: (step) => focus(focused + step),
    confirm: () => buttons[focused].press(),
  };
}
