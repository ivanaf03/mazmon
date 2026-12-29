import { createSlotHealth } from './slotHealth.js';
import { TEAM_STATS_WIDTH, createTeamStats } from './teamStats.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from './theme.js';
import { fillTemplate } from './format.js';

const SLOT = { width: 80, height: 56, gap: 1 };
const PORTRAIT = { x: 4, y: 3, scale: 0.8 };
const LEVEL = { x: 40, y: 10 };
const HEALTH = { x: 8, textY: 34, barY: 50 };
const STATS_X = SLOT.width + SPACING.tiny;

export const TEAM_ROSTER_WIDTH = STATS_X + TEAM_STATS_WIDTH;

function addPortrait(scene, { x, y, member, pokemon, portraits }) {
  portraits.request(pokemon, (textureKey) => {
    const image = scene.add
      .image(x + PORTRAIT.x, y + PORTRAIT.y, textureKey)
      .setOrigin(0)
      .setScale(PORTRAIT.scale);
    if (!member.defeated) return;
    image.setTint(FILLS.team.defeated.tint).setAlpha(FILLS.team.defeated.alpha);
  });
}

function addLevel(scene, { x, y, member, text }) {
  const label = member.isMaxLevel ? text.maxLevel : fillTemplate(text.slotLevel, member);
  scene.add
    .text(x + LEVEL.x, y + LEVEL.y, label, TEXT_STYLES.body)
    .setColor(member.isMaxLevel ? COLORS.highlight : COLORS.text);
}

function addSlot(scene, { x, y, member, isLeader, pokedex, portraits, text }) {
  scene.add
    .rectangle(x, y, SLOT.width, SLOT.height, FILLS.panel)
    .setOrigin(0)
    .setStrokeStyle(1, isLeader ? FILLS.selection : FILLS.divider);
  addPortrait(scene, {
    x,
    y,
    member,
    pokemon: pokedex.getPokemon(member.pokemonId),
    portraits,
  });
  addLevel(scene, { x, y, member, text });
  createSlotHealth(scene, {
    x: x + HEALTH.x,
    textY: y + HEALTH.textY,
    barY: y + HEALTH.barY,
    template: text.slotHealth,
  }).show(member, { isLeader, isSameCreature: false });
}

export function createTeamRoster(scene, { x, centerY, team, pokedex, portraits, text }) {
  const step = SLOT.height + SLOT.gap;
  const top = Math.round(centerY - (team.members.length * step - SLOT.gap) / 2);
  const rows = team.members.map((member, index) => ({ y: top + index * step }));
  team.members.forEach((member, index) =>
    addSlot(scene, {
      x,
      y: rows[index].y,
      member,
      isLeader: index === team.leader,
      pokedex,
      portraits,
      text: text.run,
    }),
  );
  const stats = createTeamStats(scene, {
    x: x + STATS_X,
    rows: rows.map(({ y }) => ({ y, height: SLOT.height })),
    pokedex,
    text,
  });
  stats.draw(team);
  stats.setOpen(true);
}
