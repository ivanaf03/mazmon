import { itemKeyFor } from '../assets/items.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { describeEffects, growsWithLevel } from '../ui/itemText.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const LAYOUT = { iconSize: 60, textX: 72, nameY: 20, effectY: 64 };
const FULL_PERCENT = 100;
const EMPTY_TEXTURE = '__DEFAULT';

export function createItemPanel(scene, config) {
  const { x, y, width, text, typeChart, itemChance, reviveChance, reviveRatio } = config;
  const itemsText = text.wiki.items;
  const wrapped = { wordWrap: { width } };
  const percent = (ratio) => formatPercent(ratio * FULL_PERCENT, text);
  const icon = scene.add.image(x, y, EMPTY_TEXTURE).setOrigin(0).setVisible(false);
  const name = scene.add.text(x + LAYOUT.textX, y + LAYOUT.nameY, '', TEXT_STYLES.accent);
  const paragraphs = [TEXT_STYLES.body, TEXT_STYLES.muted, TEXT_STYLES.muted].map((style) =>
    scene.add.text(x, 0, '', { ...style, ...wrapped }),
  );

  function heldParagraphs(item) {
    const effect = describeEffects(item, { text, typeChart });
    const note = growsWithLevel(item) ? `\n${text.heldEffects.growthNote}` : '';
    const where = fillTemplate(itemsText.where, { chance: percent(itemChance) });
    return [`${effect}${note}`, itemsText.rules, where];
  }

  function reviveParagraphs(item) {
    const values = { name: item.name, percent: percent(reviveRatio) };
    const where = fillTemplate(itemsText.reviveWhere, { chance: percent(reviveChance) });
    return [fillTemplate(itemsText.revive, values), where, ''];
  }

  function berryParagraphs(berry) {
    const [effect] = heldParagraphs(berry);
    return [effect, itemsText.berryRules, itemsText.berryWhere];
  }

  function paragraphsOf(item) {
    if (item.tree) return berryParagraphs(item);
    return item.effects ? heldParagraphs(item) : reviveParagraphs(item);
  }

  function stack(contents) {
    let top = y + LAYOUT.effectY;
    paragraphs.forEach((paragraph, index) => {
      paragraph.setText(contents[index]).setY(top);
      top += paragraph.height + SPACING.small;
    });
  }

  return {
    show(item) {
      icon
        .setTexture(itemKeyFor(item.id))
        .setDisplaySize(LAYOUT.iconSize, LAYOUT.iconSize)
        .setVisible(true);
      name.setText(item.name);
      stack(paragraphsOf(item));
    },
  };
}
