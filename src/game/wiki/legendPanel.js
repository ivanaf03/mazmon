import { fillTemplate } from '../ui/format.js';
import { COLORS, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';
import { createDetailSprite } from './detailSprite.js';

const MAX_TYPES = 2;
const LAYOUT = {
  sprite: { x: 36, top: 8, height: 66 },
  chips: { y: 84, width: 72, height: 13, spacing: 17 },
  storyX: 82,
};
const PARAGRAPH_BREAK = '\n\n';

function createChips(scene, { x, y, typeChart }) {
  const { width, height, spacing, y: firstY } = LAYOUT.chips;
  const chips = Array.from({ length: MAX_TYPES }, (unused, index) =>
    createTypeChip(scene, { x, y: y + firstY + index * spacing, width, height }),
  );
  return (types) =>
    chips.forEach(({ box, text, show }, index) => {
      const type = types[index];
      [box, text].forEach((part) => part.setVisible(Boolean(type)));
      if (type) show(typeChart, type);
    });
}

export function createLegendPanel(scene, config) {
  const { x, y, width, height, nameSpot, text, typeChart, legendOf, loadOptions } = config;
  const { unknown: unknownText, legends: wording } = text.wiki;
  const sprite = createDetailSprite(scene, {
    x: x + LAYOUT.sprite.x,
    stand: { top: y + LAYOUT.sprite.top, height: LAYOUT.sprite.height },
    loadOptions,
  });
  const name = scene.add.text(nameSpot.x, nameSpot.y, '', TEXT_STYLES.accent);
  const showChips = createChips(scene, { x, y, typeChart });
  const story = scene.add.text(x + LAYOUT.storyX, y, '', {
    ...TEXT_STYLES.body,
    wordWrap: { width: width - LAYOUT.storyX },
  });
  const unknown = scene.add
    .text(x + width / 2, y + height / 2, unknownText, {
      ...TEXT_STYLES.title,
      color: COLORS.muted,
    })
    .setOrigin(0.5);

  function storyOf({ id }, template) {
    const values = { seed: unknownText };
    return legendOf(id)
      .scenes.map(({ title, line }) =>
        fillTemplate(template, { title, line: fillTemplate(line, values) }),
      )
      .join(PARAGRAPH_BREAK);
  }

  function writeStory(pokemon) {
    story.setText(storyOf(pokemon, wording.spaciousScene));
    if (story.height > height) story.setText(storyOf(pokemon, wording.compactScene));
  }

  return {
    show(pokemon) {
      unknown.setVisible(false);
      name.setText(pokemon.name);
      showChips(pokemon.types);
      writeStory(pokemon);
      sprite.show(pokemon, false);
    },
    hide() {
      unknown.setVisible(true);
      name.setText(unknownText);
      showChips([]);
      story.setText('');
      sprite.hide();
    },
    release: sprite.release,
  };
}
