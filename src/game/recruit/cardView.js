import Phaser from 'phaser';
import { fillTemplate } from '../ui/format.js';
import { createButton } from '../ui/kit/button.js';
import { drawPanel } from '../ui/kit/panel.js';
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
  buttonsY: TOP + 231,
  buttonsSpacing: 90,
  helpY: TOP + 240,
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

function createLines(scene, config) {
  const { entry, rarityColor, attackNames, text } = config;
  const news = collectionLine(config);
  const centered = (y, label, style) => scene.add.text(0, y, label, style).setOrigin(0.5, 0);
  return [
    centered(LAYOUT.rarityY, text.rarities[entry.pokemon.rarity], {
      ...TEXT_STYLES.body,
      color: colorString(rarityColor),
    }),
    centered(
      LAYOUT.attacksY,
      fillTemplate(text.recruit.attacks, { attacks: attackNames.join(ATTACK_SEPARATOR) }),
      {
        ...TEXT_STYLES.body,
        align: 'center',
        wordWrap: { width: LAYOUT.textWidth },
      },
    ),
    centered(LAYOUT.newsY, news.label, news.style),
    centered(LAYOUT.helpY, text.recruit.help, TEXT_STYLES.muted),
  ];
}

export function createCardView(scene, config) {
  const { entry, rarityColor, typeChart, text, choices } = config;
  const area = { x: -PANEL.width / 2, y: TOP, width: PANEL.width, height: PANEL.height };
  const panel = drawPanel(scene.add.graphics(), area);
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
    focused = Phaser.Math.Wrap(index, 0, buttons.length);
    buttons.forEach((button, buttonIndex) => button.setFocused(buttonIndex === focused));
  }

  focus(0);
  return {
    container,
    move: (step) => focus(focused + step),
    confirm: () => buttons[focused].press(),
  };
}
