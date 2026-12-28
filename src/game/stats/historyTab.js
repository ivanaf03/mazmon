import { fillTemplate, formatDate, formatDuration } from '../ui/format.js';
import { createTable } from '../ui/kit/table.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const AREA = { x: 7, y: 24, width: 466, height: 232 };
const VISIBLE_ROWS = 14;
const COLUMNS = [
  { key: 'result', x: 8 },
  { key: 'floor', x: 120 },
  { key: 'time', x: 170 },
  { key: 'starter', x: 240 },
  { key: 'date', x: 410 },
];
const RESULT_STYLES = {
  victory: TEXT_STYLES.success,
  defeat: TEXT_STYLES.danger,
  abandoned: TEXT_STYLES.muted,
};
const MISSING = '-';

function cellsOf(entry, { text, names }) {
  return {
    result: text.stats.history.results[entry.result],
    floor: String(entry.floor),
    time: formatDuration(entry.elapsedMs),
    starter: names.get(entry.starterId) ?? MISSING,
    date: formatDate(entry.endedAt, text),
  };
}

export function showHistoryTab(scene, { stats, text, pokedex }) {
  const labels = text.stats.history;
  const names = new Map(pokedex.allPokemon().map((pokemon) => [pokemon.id, pokemon.name]));
  createTable(scene, {
    area: AREA,
    visibleRows: VISIBLE_ROWS,
    columns: COLUMNS.map((column) => ({ ...column, label: labels.columns[column.key] })),
    entries: stats.history.map((entry) => ({
      cells: cellsOf(entry, { text, names }),
      colors: { result: RESULT_STYLES[entry.result].color },
    })),
  });
  const count = fillTemplate(labels.count, { count: stats.history.length });
  scene.add
    .text(AREA.x + AREA.width, AREA.y + AREA.height + SPACING.tiny, count, TEXT_STYLES.muted)
    .setOrigin(1, 0);
}
