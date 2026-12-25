import { topUses } from '../../core/stats/playerStats.js';
import { formatWhole } from '../ui/format.js';
import { createBar } from '../ui/kit/bar.js';
import { createPanel } from '../ui/kit/panel.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { createTypeChip } from '../ui/typeChip.js';

const TOP_COUNT = 9;
const COLUMN = { top: 24, width: 230, height: 222, gap: 6, left: 7 };
const ROW = { firstOffset: 26, height: 21, labelWidth: 92, barWidth: 96, barHeight: 5 };
const CHIP = { width: 62, height: 13 };
const NOTE_Y = 250;

function addColumnFrame(scene, x, title) {
  createPanel(scene, { x, y: COLUMN.top, width: COLUMN.width, height: COLUMN.height });
  scene.add.text(x + SPACING.medium, COLUMN.top + SPACING.small, title, TEXT_STYLES.accent);
}

function addUseRow(scene, { x, y, entry, maximum, text, drawLabel }) {
  drawLabel(x + SPACING.medium, y);
  const barX = x + SPACING.medium + ROW.labelWidth;
  const bar = createBar(scene, {
    x: barX,
    y: y + SPACING.small,
    width: ROW.barWidth,
    height: ROW.barHeight,
    fill: FILLS.accent,
  });
  bar.setValue(entry.count / maximum, { animate: true });
  scene.add
    .text(barX + ROW.barWidth + SPACING.small, y, formatWhole(entry.count, text), TEXT_STYLES.body)
    .setOrigin(0, 0);
}

function addUseColumn(scene, { x, title, entries, text, drawLabel }) {
  addColumnFrame(scene, x, title);
  const maximum = entries[0]?.count ?? 1;
  entries.forEach((entry, index) => {
    const y = COLUMN.top + ROW.firstOffset + index * ROW.height;
    addUseRow(scene, {
      x,
      y,
      entry,
      maximum,
      text,
      drawLabel: (labelX, labelY) => drawLabel(entry, labelX, labelY),
    });
  });
}

export function showCreaturesTab(scene, { stats, text, pokedex }) {
  const knownIds = new Set(pokedex.allPokemon().map((pokemon) => String(pokemon.id)));
  const creatures = topUses(stats.creatureUses, Number.POSITIVE_INFINITY)
    .filter((entry) => knownIds.has(entry.key))
    .slice(0, TOP_COUNT);
  const types = topUses(stats.typeUses, Number.POSITIVE_INFINITY)
    .filter((entry) => pokedex.typeChart[entry.key])
    .slice(0, TOP_COUNT);
  addUseColumn(scene, {
    x: COLUMN.left,
    title: text.stats.creatures.byPokemon,
    entries: creatures,
    text,
    drawLabel: (entry, x, y) =>
      scene.add.text(x, y, pokedex.getPokemon(Number(entry.key)).name, TEXT_STYLES.body),
  });
  addUseColumn(scene, {
    x: COLUMN.left + COLUMN.width + COLUMN.gap,
    title: text.stats.creatures.byType,
    entries: types,
    text,
    drawLabel: (entry, x, y) =>
      createTypeChip(scene, { x, y: y + 1, ...CHIP }).show(pokedex.typeChart, entry.key),
  });
  scene.add.text(COLUMN.left, NOTE_Y, text.stats.creatures.note, TEXT_STYLES.muted);
}
