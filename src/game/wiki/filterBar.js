import Phaser from 'phaser';
import { DEFAULT_FILTERS, SORT_KEYS } from '../../core/wiki/query.js';
import { fillTemplate } from '../ui/format.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { COLORS, FILLS, TEXT_STYLES } from '../ui/theme.js';

const TOP_LEFT = [0, 0];
const SEARCH_MAX_LENGTH = 14;
const CARET = '_';
const LAYOUT = {
  typeX: 0,
  rarityX: 90,
  sortX: 204,
  clearX: 306,
  countRight: 472,
  searchY: 15,
  searchWidth: 264,
  searchHeight: 14,
  searchPadding: 3,
  searchBorder: 1,
};

function isPrintable(event) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

function nextChoice(choices, current) {
  return choices[(choices.indexOf(current) + 1) % choices.length];
}

function createSearchField(scene, x, y) {
  const { searchWidth, searchHeight, searchPadding } = LAYOUT;
  const box = scene.add
    .rectangle(x, y, searchWidth, searchHeight, FILLS.field)
    .setOrigin(0)
    .setStrokeStyle(LAYOUT.searchBorder, FILLS.border)
    .setInteractive({ useHandCursor: true });
  const label = scene.add.text(x + searchPadding, y, '', TEXT_STYLES.body);
  return { box, label };
}

export function createFilterBar(scene, config) {
  const { x, y, text, typeChart, rarities, onChange } = config;
  const wikiText = text.wiki;
  const choices = {
    type: [null, ...Object.keys(typeChart)],
    rarity: [null, ...rarities],
    sort: SORT_KEYS,
  };
  const valueLabels = {
    type: (type) => (type ? typeChart[type].name : wikiText.anyType),
    rarity: (rarity) => (rarity ? text.rarities[rarity] : wikiText.anyRarity),
    sort: (sort) => wikiText.sorts[sort],
  };
  let filters = { ...DEFAULT_FILTERS };
  let typing = config.startTyping ?? false;

  const cycleButton = (key, buttonX) =>
    createButton(scene, {
      x: x + buttonX,
      y,
      label: '',
      origin: TOP_LEFT,
      variant: BUTTON_VARIANTS.plain,
      onPress: () => update({ [key]: nextChoice(choices[key], filters[key]) }),
    });
  const buttons = {
    type: cycleButton('type', LAYOUT.typeX),
    rarity: cycleButton('rarity', LAYOUT.rarityX),
    sort: cycleButton('sort', LAYOUT.sortX),
  };
  createButton(scene, {
    x: x + LAYOUT.clearX,
    y,
    label: wikiText.filters.clear,
    origin: TOP_LEFT,
    variant: BUTTON_VARIANTS.plain,
    onPress: () => clear(),
  });
  const count = scene.add.text(x + LAYOUT.countRight, y, '', TEXT_STYLES.muted).setOrigin(1, 0);
  const search = createSearchField(scene, x, y + LAYOUT.searchY);

  function render() {
    Object.entries(buttons).forEach(([key, button]) =>
      button.setLabel(
        fillTemplate(wikiText.filters[key], { value: valueLabels[key](filters[key]) }),
      ),
    );
    const value = typing ? `${filters.search}${CARET}` : filters.search;
    search.label.setText(fillTemplate(wikiText.filters.search, { value }));
    search.label.setColor(typing ? COLORS.highlight : COLORS.text);
    search.box.setStrokeStyle(LAYOUT.searchBorder, typing ? FILLS.focus : FILLS.border);
  }

  function update(changes) {
    filters = { ...filters, ...changes };
    render();
    onChange(filters);
  }

  function setTyping(active) {
    typing = active;
    render();
  }

  function clear() {
    typing = false;
    update(DEFAULT_FILTERS);
  }

  function onKey(event) {
    if (!typing) return;
    if (event.key === 'Enter') setTyping(false);
    if (event.key === 'Backspace') update({ search: filters.search.slice(0, -1) });
    if (isPrintable(event) && filters.search.length < SEARCH_MAX_LENGTH) {
      update({ search: filters.search + event.key });
    }
  }

  function onPointerDown(pointer, currentlyOver) {
    setTyping(currentlyOver.includes(search.box));
  }

  scene.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, onKey);
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
  render();

  return {
    isTyping: () => typing,
    blur: () => setTyping(false),
    showCount: (total) => count.setText(fillTemplate(wikiText.results, { count: total })),
    stop() {
      scene.input.keyboard.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, onKey);
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
    },
  };
}
