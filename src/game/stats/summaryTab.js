import { winRate } from '../../core/stats/playerStats.js';
import { fillTemplate, formatDuration, formatPercent, formatWhole } from '../ui/format.js';
import { createBar } from '../ui/kit/bar.js';
import { createPanel } from '../ui/kit/panel.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const CARD = { width: 90, height: 64, gap: 4, columns: 5, top: 26, left: 7 };
const VALUE_OFFSET_Y = 30;
const LABEL_OFFSET_Y = 8;
const NOTE_OFFSET_Y = 50;
const RESULTS = { top: 172, rowHeight: 22, labelWidth: 110, barWidth: 250, barHeight: 6 };
const FULL_PERCENT = 100;

function cardsOf(stats, { text, floorCount }) {
  const labels = text.stats.summary;
  const whole = (value) => formatWhole(value, text);
  const percent = formatPercent(winRate(stats) * FULL_PERCENT, text);
  return [
    {
      label: labels.runs,
      value: whole(stats.runs),
      note: fillTemplate(labels.winRate, { percent }),
    },
    {
      label: labels.wins,
      value: whole(stats.wins),
      note: fillTemplate(labels.abandoned, { count: stats.abandoned }),
    },
    {
      label: labels.bestFloor,
      value: whole(stats.bestFloor),
      note: fillTemplate(labels.bestFloorNote, { total: floorCount }),
    },
    {
      label: labels.bestTime,
      value: stats.bestTimeMs === null ? '-' : formatDuration(stats.bestTimeMs),
      note: stats.bestTimeMs === null ? labels.noBestTime : '',
    },
    { label: labels.playTime, value: formatDuration(stats.playTimeMs) },
    { label: labels.defeated, value: whole(stats.defeated) },
    { label: labels.recruited, value: whole(stats.recruited) },
    {
      label: labels.bosses,
      value: whole(stats.bosses),
      note: fillTemplate(labels.guardiansNote, { count: whole(stats.guardians) }),
    },
    { label: labels.damageDealt, value: whole(stats.damageDealt) },
    { label: labels.damageTaken, value: whole(stats.damageTaken) },
  ];
}

function addCard(scene, card, index) {
  const column = index % CARD.columns;
  const row = Math.floor(index / CARD.columns);
  const x = CARD.left + column * (CARD.width + CARD.gap);
  const y = CARD.top + row * (CARD.height + CARD.gap);
  const centerX = x + CARD.width / 2;
  createPanel(scene, { x, y, width: CARD.width, height: CARD.height });
  scene.add.text(centerX, y + LABEL_OFFSET_Y, card.label, TEXT_STYLES.muted).setOrigin(0.5, 0);
  scene.add.text(centerX, y + VALUE_OFFSET_Y, card.value, TEXT_STYLES.title).setOrigin(0.5);
  if (card.note)
    scene.add.text(centerX, y + NOTE_OFFSET_Y, card.note, TEXT_STYLES.muted).setOrigin(0.5);
}

function addResultBars(scene, stats, text) {
  const results = text.stats.history.results;
  const rows = [
    { label: results.victory, count: stats.wins, fill: FILLS.barFill },
    { label: results.defeat, count: stats.runs - stats.wins - stats.abandoned, fill: FILLS.danger },
    { label: results.abandoned, count: stats.abandoned, fill: FILLS.unknownType },
  ];
  rows.forEach((row, index) => {
    const y = RESULTS.top + index * RESULTS.rowHeight;
    const barX = CARD.left + RESULTS.labelWidth;
    scene.add.text(CARD.left + SPACING.small, y, row.label, TEXT_STYLES.body);
    const bar = createBar(scene, {
      x: barX,
      y: y + SPACING.small,
      width: RESULTS.barWidth,
      height: RESULTS.barHeight,
      fill: row.fill,
    });
    bar.setValue(row.count / stats.runs, { animate: true });
    scene.add.text(
      barX + RESULTS.barWidth + SPACING.medium,
      y,
      formatWhole(row.count, text),
      TEXT_STYLES.body,
    );
  });
}

const MACHINE_ROW = 3;

function addMachineLine(scene, text) {
  const { wallet, capsule } = scene.registry.get('collection');
  const line = fillTemplate(text.stats.summary.machine, {
    earned: formatWhole(wallet.earned, text),
    spent: formatWhole(wallet.spent, text),
    pulls: formatWhole(capsule.pulls, text),
    obtained: formatWhole(capsule.obtained.length, text),
  });
  const y = RESULTS.top + MACHINE_ROW * RESULTS.rowHeight;
  scene.add.text(CARD.left + SPACING.small, y, line, TEXT_STYLES.muted);
}

export function showSummaryTab(scene, { stats, text }) {
  const floorCount = scene.registry.get('pokedex').allFloors().length;
  cardsOf(stats, { text, floorCount }).forEach((card, index) => addCard(scene, card, index));
  addResultBars(scene, stats, text);
  addMachineLine(scene, text);
}
