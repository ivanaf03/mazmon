import { stoneKeyFor } from '../assets/stones.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';

const LAYOUT = {
  iconSize: 60,
  textX: 72,
  nameY: 6,
  chip: { width: 80, height: 13, y: 26 },
  whereY: 66,
  portrait: { size: 26, gap: 2, columns: 10, rows: 3 },
};
const FULL_PERCENT = 100;
const EMPTY_TEXTURE = '__DEFAULT';

function createPortraitPool(scene, { x, portraits }) {
  const { size, gap, columns, rows } = LAYOUT.portrait;
  const images = Array.from({ length: columns * rows }, (_, index) =>
    scene.add
      .image(x + (index % columns) * (size + gap), 0, EMPTY_TEXTURE)
      .setOrigin(0)
      .setVisible(false),
  );
  let shown = [];
  return {
    capacity: images.length,
    show(pokemonList, y) {
      shown = pokemonList.slice(0, images.length);
      images.forEach((image, index) =>
        image.setY(y + Math.floor(index / columns) * (size + gap)).setVisible(false),
      );
      shown.forEach((pokemon, index) =>
        portraits.request(pokemon, (textureKey) => {
          if (shown[index] !== pokemon) return;
          images[index].setTexture(textureKey).setDisplaySize(size, size).setVisible(true);
        }),
      );
    },
  };
}

export function createStonePanel(scene, config) {
  const { x, y, width, text, typeChart, chance, usersOf, portraits } = config;
  const stonesText = text.wiki.stones;
  const wrapped = { wordWrap: { width } };
  const icon = scene.add.image(x, y, EMPTY_TEXTURE).setOrigin(0).setVisible(false);
  const name = scene.add.text(x + LAYOUT.textX, y + LAYOUT.nameY, '', TEXT_STYLES.accent);
  const chip = createTypeChip(scene, {
    x: x + LAYOUT.textX,
    y: y + LAYOUT.chip.y,
    width: LAYOUT.chip.width,
    height: LAYOUT.chip.height,
  });
  const where = scene.add.text(x, y + LAYOUT.whereY, '', { ...TEXT_STYLES.body, ...wrapped });
  const title = scene.add.text(x, 0, '', TEXT_STYLES.accent);
  const note = scene.add.text(x, 0, stonesText.noUsers, { ...TEXT_STYLES.muted, ...wrapped });
  const pool = createPortraitPool(scene, { x, portraits });

  function showUsers(users) {
    const titleY = where.y + where.height + SPACING.small;
    const usersY = titleY + title.height + SPACING.tiny;
    const template = users.length > pool.capacity ? stonesText.someUsers : stonesText.users;
    title
      .setText(fillTemplate(template, { count: users.length, shown: pool.capacity }))
      .setY(titleY);
    note.setY(usersY).setVisible(users.length === 0);
    pool.show(users, usersY);
  }

  return {
    show(stone) {
      const users = usersOf(stone.type);
      const values = {
        type: typeChart[stone.type].name,
        chance: formatPercent(chance * FULL_PERCENT, text),
      };
      icon
        .setTexture(stoneKeyFor(stone.type))
        .setDisplaySize(LAYOUT.iconSize, LAYOUT.iconSize)
        .setVisible(true);
      name.setText(stone.name);
      chip.show(typeChart, stone.type);
      where.setText(fillTemplate(stonesText.where, values));
      showUsers(users);
    },
  };
}
