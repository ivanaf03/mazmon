import Phaser from 'phaser';
import { rarityChance } from '../../core/run/itemRarity.js';
import { itemKeyFor } from '../assets/items.js';
import { SMALLEST_SIZE, fontSizeOf } from '../ui/fitText.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { rarityColorOf } from '../ui/itemRarity.js';
import { describeEffects } from '../ui/itemText.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const LAYOUT = { iconSize: 60, textX: 72, nameY: 14, rarityY: 30, effectY: 62 };
const LEGENDARY = 'legendary';
const FULL_PERCENT = 100;
const EMPTY_TEXTURE = '__DEFAULT';

export function createItemPanel(scene, config) {
  const {
    x,
    y,
    width,
    bottom,
    text,
    typeChart,
    itemChance,
    reviveChance,
    reviveRatio,
    itemRarities,
  } = config;
  const itemsText = text.wiki.items;
  const wrapped = { wordWrap: { width } };
  const percent = (ratio) => formatPercent(ratio * FULL_PERCENT, text);
  const icon = scene.add.image(x, y, EMPTY_TEXTURE).setOrigin(0).setVisible(false);
  const name = scene.add.text(x + LAYOUT.textX, y + LAYOUT.nameY, '', TEXT_STYLES.accent);
  const rarityLine = scene.add.text(x + LAYOUT.textX, y + LAYOUT.rarityY, '', TEXT_STYLES.body);
  const paragraphs = [TEXT_STYLES.body, TEXT_STYLES.muted, TEXT_STYLES.muted].map((style) =>
    scene.add.text(x, 0, '', { ...style, ...wrapped }),
  );
  const fullSize = fontSizeOf(paragraphs[0]);

  function heldParagraphs(item) {
    const effect = describeEffects(item, { text, typeChart });
    if (item.isExclusive) return [effect, itemsText.rules, itemsText.exclusiveWhere[item.id]];
    const where = fillTemplate(itemsText.where, { chance: percent(itemChance) });
    const isLegendary = item.rarity === LEGENDARY;
    const places = isLegendary ? `${where} ${itemsText.legendaryWhere}` : where;
    return [effect, itemsText.rules, places];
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

  function describeRarity({ rarity, isExclusive }) {
    if (isExclusive) return text.rarities[rarity];
    const chance = percent(rarityChance(rarity, itemRarities));
    return fillTemplate(itemsText.rarity, { rarity: text.rarities[rarity], chance });
  }

  function showRarity(item) {
    const { rarity } = item;
    rarityLine.setVisible(rarity !== undefined);
    if (rarity === undefined) return;
    const { rgba } = Phaser.Display.Color.IntegerToColor(rarityColorOf({ rarity }));
    rarityLine.setText(describeRarity(item)).setColor(rgba);
  }

  function shrinkTogether(contents) {
    const gaps = SPACING.small * (paragraphs.length - 1);
    const available = bottom - y - LAYOUT.effectY - gaps;
    const total = () => paragraphs.reduce((sum, { height }) => sum + height, 0);
    paragraphs.forEach((paragraph, index) =>
      paragraph.setText(contents[index]).setFontSize(fullSize),
    );
    for (let size = fullSize - 1; total() > available && size >= SMALLEST_SIZE; size -= 1) {
      paragraphs.forEach((paragraph) => paragraph.setFontSize(size));
    }
  }

  function stack(contents) {
    shrinkTogether(contents);
    let top = y + LAYOUT.effectY;
    paragraphs.forEach((paragraph) => {
      paragraph.setY(top);
      top += paragraph.height + SPACING.small;
    });
  }

  return {
    clear() {
      icon.setVisible(false);
      [name, rarityLine, ...paragraphs].forEach((label) => label.setText(''));
    },
    show(item) {
      icon
        .setTexture(itemKeyFor(item.id))
        .setDisplaySize(LAYOUT.iconSize, LAYOUT.iconSize)
        .setVisible(true);
      name.setText(item.name);
      showRarity(item);
      stack(paragraphsOf(item));
    },
  };
}
