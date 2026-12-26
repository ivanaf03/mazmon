import Phaser from 'phaser';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { DEFAULT_FILTERS, queryWiki } from '../../core/wiki/query.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { createDetailPanel } from './detailPanel.js';
import { createFilterBar } from './filterBar.js';
import { createWikiGrid } from './grid.js';

export const BROWSER_LAYOUT = Object.freeze({
  filterBar: { x: 4, y: 20 },
  grid: { x: 4, y: 50, columns: 6, rows: 5, cellSize: 44 },
  detail: { x: 276, y: 50, width: 200, height: 194 },
});
const SPACE = ' ';
const ARROW_PREFIX = 'Arrow';
const LEVEL_STEP = { small: 1, large: 10 };

function isArrow(event) {
  return event?.key?.startsWith(ARROW_PREFIX) ?? false;
}

export function createPokemonBrowser(scene, config) {
  const { text, pokedex, balance, entries, isKnown, layout = BROWSER_LAYOUT } = config;
  const portraits = createPortraitLoader(scene, pokedex.typeChart);
  let selected = null;
  const detail = createDetailPanel(scene, {
    ...layout.detail,
    text,
    typeChart: pokedex.typeChart,
    chances: createChanceTable(pokedex.allPokemon(), balance.recruit.rarityWeights),
    isKnown,
    formulas: balance.formulas,
    maxLevel: config.maxLevel,
    onEvolution: config.onEvolution,
    loadOptions: { typeChart: pokedex.typeChart, fallbackSize: balance.actor.fallbackSpriteSize },
  });
  const grid = createWikiGrid(scene, {
    ...layout.grid,
    portraits,
    isKnown,
    emptyMessage: text.wiki.noResults,
    onSelect: (pokemon) => {
      selected = pokemon;
      if (pokemon) detail.show(pokemon);
      else detail.clear();
    },
  });
  const filterBar = createFilterBar(scene, {
    ...layout.filterBar,
    text,
    typeChart: pokedex.typeChart,
    rarities: Object.keys(balance.recruit.rarityWeights),
    startTyping: config.searchFirst ?? false,
    onChange: (filters) => applyFilters(filters),
  });

  function applyFilters(filters) {
    const results = queryWiki(entries, filters, isKnown);
    filterBar.showCount(results.length);
    grid.setEntries(results);
  }

  const { columns } = layout.grid;
  const navigate = (delta) => (event) => {
    if (!filterBar.isTyping() || isArrow(event)) grid.moveSelection(delta);
  };
  const changeLevel = (direction) => (event) =>
    detail.changeLevel(direction * (event?.shiftKey ? LEVEL_STEP.small : LEVEL_STEP.large));
  const stopNavigation = listenNavigation(scene.input.keyboard, {
    pageUp: changeLevel(1),
    pageDown: changeLevel(-1),
    up: navigate(-columns),
    down: navigate(columns),
    left: navigate(-1),
    right: navigate(1),
    confirm: (event) => {
      const isTypingSpace = filterBar.isTyping() && event?.key === SPACE;
      if (selected && !isTypingSpace) config.onConfirm?.(selected);
    },
  });
  const onWheel = (pointer, currentlyOver, deltaX, deltaY) => grid.scrollBy(Math.sign(deltaY));
  scene.input.on(Phaser.Input.Events.POINTER_WHEEL, onWheel);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    stopNavigation();
    scene.input.off(Phaser.Input.Events.POINTER_WHEEL, onWheel);
    filterBar.stop();
    portraits.stop();
    detail.release();
  });
  applyFilters(DEFAULT_FILTERS);
  if (config.initialId) grid.selectId(config.initialId);

  return {
    selected: () => selected,
    leaveSearch() {
      if (!filterBar.isTyping()) return false;
      filterBar.blur();
      return true;
    },
  };
}
