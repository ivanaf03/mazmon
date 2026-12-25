import Phaser from 'phaser';
import { createButton } from '../ui/button.js';
import { fillTemplate } from '../ui/format.js';
import { FILLS, TEXT_STYLES } from '../ui/style.js';
import { COLUMN_HEIGHT, createPokemonColumn } from './pokemonColumn.js';

const PANEL = { width: 200, height: 256 };
const TOP = -PANEL.height / 2;
const LAYOUT = {
  rarityY: TOP + 4,
  columnY: TOP + 18,
  attacksY: TOP + 22 + COLUMN_HEIGHT,
  ownedY: TOP + 200,
  buttonsY: TOP + 224,
  buttonsSpacing: 90,
  helpY: TOP + 240,
  textWidth: 188,
};
const FRAME_LINE_WIDTH = 1;
const ATTACK_SEPARATOR = ' · ';

function colorString(color) {
  return Phaser.Display.Color.IntegerToColor(color).rgba;
}

function createLines(scene, config) {
  const { pokemon, owned, rarityColor, attackNames, text } = config;
  const centered = (y, label, style) => scene.add.text(0, y, label, style).setOrigin(0.5, 0);
  return [
    centered(LAYOUT.rarityY, text.rarities[pokemon.rarity], {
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
    centered(LAYOUT.ownedY, owned ? text.recruit.owned : text.recruit.newEntry, TEXT_STYLES.muted),
    centered(LAYOUT.helpY, text.recruit.help, TEXT_STYLES.muted),
  ];
}

export function createCardView(scene, config) {
  const { pokemon, health, rarityColor, typeChart, text, choices } = config;
  const { width, height } = scene.scale;
  const panel = scene.add
    .rectangle(0, 0, PANEL.width, PANEL.height, FILLS.panel)
    .setStrokeStyle(FRAME_LINE_WIDTH, rarityColor);
  const column = scene.add.container(
    0,
    LAYOUT.columnY,
    createPokemonColumn(scene, { pokemon, health, typeChart, text }),
  );
  const buttons = choices.map((choice, index) =>
    createButton(scene, {
      x: (index - (choices.length - 1) / 2) * LAYOUT.buttonsSpacing,
      y: LAYOUT.buttonsY,
      label: choice.label,
      onPress: choice.onPress,
      onOver: () => focus(index),
      onOut: () => focus(focused),
    }),
  );
  const container = scene.add.container(width / 2, height / 2, [
    panel,
    column,
    ...createLines(scene, config),
    ...buttons.map((button) => button.object),
  ]);
  let focused = 0;

  function focus(index) {
    focused = Phaser.Math.Wrap(index, 0, buttons.length);
    buttons.forEach((button, buttonIndex) => button.setHighlighted(buttonIndex === focused));
  }

  focus(0);
  return {
    container,
    move: (step) => focus(focused + step),
    confirm: () => choices[focused].onPress(),
  };
}
