import { fitText } from './fitText.js';
import { createCell } from './kit/cell.js';
import { usesLargerText } from './largerText.js';
import { usesReducedEffects } from './reducedEffects.js';
import { COLORS, DURATIONS, FILLS, HUD_DEPTHS, TEXT_STYLES } from './theme.js';
import { createTypeChip } from './typeChip.js';

export const TEAM_STATS_WIDTH = 304;

const LINE_HEIGHT = 13;
const LEFT = { x: 6, width: 136 };
const CHIP = { width: 66, height: 12, gap: 3 };
const LARGER_TEXT_RISE = 3;
const STAT = { labelX: 148, valueRight: 250, barX: 255, barWidth: 44, barHeight: 4 };
const LINES = { name: 0, chips: 1, moves: 2, held: 3 };
const STAT_IDS = ['attack', 'health', 'defense', 'speed'];
const MAX_TYPES = 2;
const FULL_RATING = 100;
const DEFEATED_ALPHA = FILLS.team.defeated.alpha;
const SLIDE = { distance: 16, ease: 'Cubic.easeOut' };
const JOINT = ' + ';

const lineY = (top, line) => top + line * LINE_HEIGHT;

function createStatLine(scene, { y, rise, label }) {
  const middle = y + LINE_HEIGHT / 2 + 1;
  const name = scene.add.text(STAT.labelX, y - rise, label, TEXT_STYLES.muted);
  const value = scene.add.text(STAT.valueRight, y - rise, '', TEXT_STYLES.body).setOrigin(1, 0);
  const bar = (color) =>
    scene.add.rectangle(STAT.barX, middle, STAT.barWidth, STAT.barHeight, color).setOrigin(0, 0.5);
  const track = bar(FILLS.barTrack);
  const fill = bar(FILLS.frame);
  return {
    parts: [name, value, track, fill],
    show({ amount, rating, isBest }) {
      value.setText(amount).setColor(isBest ? COLORS.highlight : COLORS.text);
      fill
        .setScale(Math.min(1, rating / FULL_RATING), 1)
        .setFillStyle(isBest ? FILLS.accent : FILLS.frame);
    },
  };
}

function createRow(scene, { y, height, pokedex, text }) {
  const { typeChart } = pokedex;
  const frame = createCell(scene, { x: 0, y, width: TEAM_STATS_WIDTH, height });
  const top = y + (height - STAT_IDS.length * LINE_HEIGHT) / 2 - 1;
  const rise = usesLargerText(scene) ? LARGER_TEXT_RISE : 0;
  const lineText = (line, style) => scene.add.text(LEFT.x, lineY(top, line) - rise, '', style);
  const name = lineText(LINES.name, TEXT_STYLES.accent);
  const moves = lineText(LINES.moves, TEXT_STYLES.body);
  const held = lineText(LINES.held, TEXT_STYLES.muted);
  const chips = Array.from({ length: MAX_TYPES }, (unused, index) =>
    createTypeChip(scene, {
      x: LEFT.x + index * (CHIP.width + CHIP.gap),
      y: lineY(top, LINES.chips) + 2,
      width: CHIP.width,
      height: CHIP.height,
    }),
  );
  const stats = STAT_IDS.map((stat, index) =>
    createStatLine(scene, { y: lineY(top, index), rise, label: text.wiki.stats[stat] }),
  );
  const contents = scene.add.container(0, 0, [
    name,
    ...chips.flatMap((chip) => [chip.box, chip.text]),
    moves,
    held,
    ...stats.flatMap(({ parts }) => parts),
  ]);
  const container = scene.add.container(0, 0, [...frame.parts, contents]);

  function showTypes(types) {
    chips.forEach((chip, index) => {
      const type = types[index];
      [chip.box, chip.text].forEach((part) => part.setVisible(Boolean(type)));
      if (type) chip.show(typeChart, type);
    });
    const names = types.map((type) => pokedex.attackForType(type).name);
    fitText(moves, names.join(text.listSeparator), LEFT.width);
  }

  function showHeld(heldIds) {
    const names = heldIds.map((id) => pokedex.getItem(id).name);
    fitText(held, names.join(JOINT) || text.run.stats.noItem, LEFT.width);
  }

  return {
    container,
    show(member, { isLeader, best }) {
      const pokemon = pokedex.getPokemon(member.pokemonId);
      frame.show({ focused: isLeader });
      fitText(name, pokemon.name, LEFT.width);
      showTypes(pokemon.types);
      showHeld(member.heldIds);
      STAT_IDS.forEach((stat, index) =>
        stats[index].show({
          amount: amountOf(member, stat),
          rating: member.ratings[stat],
          isBest: amountOf(member, stat) === best[stat],
        }),
      );
      contents.setAlpha(member.defeated ? DEFEATED_ALPHA : 1);
    },
  };
}

function amountOf(member, stat) {
  return stat === 'health' ? member.max : member.stats[stat];
}

function bestOf(members) {
  return Object.fromEntries(
    STAT_IDS.map((stat) => [stat, Math.max(...members.map((member) => amountOf(member, stat)))]),
  );
}

export function createTeamStats(scene, { x, rows, pokedex, text }) {
  const views = rows.map((row) => createRow(scene, { ...row, pokedex, text }));
  const container = scene.add
    .container(
      x,
      0,
      views.map((view) => view.container),
    )
    .setDepth(HUD_DEPTHS.stats)
    .setVisible(false);
  let team = null;
  let isOpen = false;

  function draw() {
    if (!team || !isOpen) return;
    const best = bestOf(team.members);
    views.forEach((view, index) => {
      const member = team.members[index];
      view.container.setVisible(Boolean(member));
      if (member) view.show(member, { isLeader: index === team.leader, best });
    });
  }

  function slideIn() {
    if (usesReducedEffects(scene)) return;
    scene.tweens.add({
      targets: container,
      x: { from: x - SLIDE.distance, to: x },
      alpha: { from: 0, to: 1 },
      duration: DURATIONS.fast,
      ease: SLIDE.ease,
    });
  }

  return {
    draw(nextTeam) {
      team = nextTeam;
      draw();
    },
    setOpen(nextOpen) {
      if (nextOpen === isOpen) return;
      isOpen = nextOpen;
      scene.tweens.killTweensOf(container);
      container.setPosition(x, 0).setAlpha(1).setVisible(isOpen);
      draw();
      if (isOpen) slideIn();
    },
  };
}
