import { DEFAULT_FILTERS, SORT_KEYS } from '../../core/wiki/query.js';
import { openChoiceMenu } from '../ui/choiceMenu.js';
import { fillTemplate } from '../ui/format.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { createSelect } from '../ui/kit/select.js';
import { createTextField } from '../ui/kit/textField.js';
import { RARITY_COLORS, TEXT_STYLES } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';

const TOP_LEFT = [0, 0];
const FIELD_HEIGHT = 14;
const SEARCH_LENGTH = 14;
const LAYOUT = {
  type: { x: 0, width: 154 },
  rarity: { x: 158, width: 154 },
  sort: { x: 316, width: 156 },
  searchY: 15,
  searchWidth: 264,
  clear: { x: 278, y: 14 },
  countRight: 472,
};
const FIELD_ROWS = [
  ['type', 'rarity', 'sort'],
  ['search', 'clear'],
];
const SEARCH_SPOT = { row: 1, column: 0 };

function filterOptions({ text, typeChart, rarities }) {
  const { wiki } = text;
  return {
    type: [
      { value: null, label: wiki.anyType },
      ...Object.keys(typeChart).map((type) => ({
        value: type,
        label: typeChart[type].name,
        fill: typeFillOf(typeChart, type),
      })),
    ],
    rarity: [
      { value: null, label: wiki.anyRarity },
      ...rarities.map((rarity) => ({
        value: rarity,
        label: text.rarities[rarity],
        fill: RARITY_COLORS[rarity],
      })),
    ],
    sort: SORT_KEYS.map((sort) => ({ value: sort, label: wiki.sorts[sort] })),
  };
}

export function createFilterBar(scene, config) {
  const { x, y, text, onChange } = config;
  const wikiText = text.wiki;
  const options = filterOptions(config);
  let filters = { ...DEFAULT_FILTERS };
  let spot = null;

  const filterSelect = (key) =>
    createSelect(scene, {
      x: x + LAYOUT[key].x,
      y,
      width: LAYOUT[key].width,
      height: FIELD_HEIGHT,
      onPress: () => openFilter(key),
    });
  const selects = {
    type: filterSelect('type'),
    rarity: filterSelect('rarity'),
    sort: filterSelect('sort'),
  };
  const clearButton = createButton(scene, {
    x: x + LAYOUT.clear.x,
    y: y + LAYOUT.clear.y,
    label: wikiText.filters.clear,
    origin: TOP_LEFT,
    variant: BUTTON_VARIANTS.plain,
    onPress: () => clear(),
  });
  const count = scene.add
    .text(x + LAYOUT.countRight, y + LAYOUT.clear.y, '', TEXT_STYLES.muted)
    .setOrigin(1, 0);
  const search = createTextField(scene, {
    x,
    y: y + LAYOUT.searchY,
    width: LAYOUT.searchWidth,
    height: FIELD_HEIGHT,
    template: wikiText.filters.search,
    maxLength: SEARCH_LENGTH,
    startTyping: config.startTyping ?? false,
    onChange: (value) => update({ search: value }),
    onTyping: () => focus(null),
  });
  const fields = { ...selects, search, clear: clearButton };

  function render() {
    Object.entries(selects).forEach(([key, select]) => {
      const { label } = options[key].find(({ value }) => value === filters[key]);
      select.setLabel(fillTemplate(wikiText.filters[key], { value: label }));
      select.setChanged(filters[key] !== DEFAULT_FILTERS[key]);
    });
    const isDefault = Object.keys(filters).every((key) => filters[key] === DEFAULT_FILTERS[key]);
    clearButton.setDisabled(isDefault);
  }

  function update(changes) {
    filters = { ...filters, ...changes };
    render();
    onChange(filters);
  }

  function openFilter(key) {
    search.stopTyping();
    openChoiceMenu(scene, {
      title: wikiText.filterTitles[key],
      options: options[key],
      current: filters[key],
      onPick: (value) => update({ [key]: value }),
    });
  }

  function clear() {
    search.clear();
    focus(null);
    update(DEFAULT_FILTERS);
  }

  function focus(nextSpot) {
    spot = nextSpot;
    const focusedKey = spot && FIELD_ROWS[spot.row][spot.column];
    Object.entries(fields).forEach(([key, field]) => field.setFocused(key === focusedKey));
  }

  function move(stepX, stepY) {
    search.stopTyping();
    const row = Math.max(0, spot.row + stepY);
    if (row >= FIELD_ROWS.length) {
      focus(null);
      return;
    }
    const lastColumn = FIELD_ROWS[row].length - 1;
    focus({ row, column: Math.min(Math.max(spot.column + stepX, 0), lastColumn) });
  }

  render();
  return {
    isTyping: search.isTyping,
    hasFocus: () => spot !== null,
    enter() {
      search.stopTyping();
      focus(SEARCH_SPOT);
    },
    move,
    press: () => fields[FIELD_ROWS[spot.row][spot.column]].press(),
    leave() {
      search.stopTyping();
      focus(null);
    },
    showCount: (total) => count.setText(fillTemplate(wikiText.results, { count: total })),
    stop: search.stop,
  };
}
