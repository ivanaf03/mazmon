import { fillTemplate } from './format.js';
import { COLORS, FILLS, TEXT_STYLES } from './style.js';
import { typeFillOf } from './typeChip.js';

const SLOT = { width: 76, height: 66, gap: 1 };
const PORTRAIT = { size: 24, scale: 0.6, inset: 2 };
const INFO_X = 30;
const ROWS = { key: 0, health: 11, bar: 24, name: 27, firstChip: 41, chipSpacing: 13 };
const BAR = { width: 44, height: 3 };
const CHIP = { width: 72, height: 12 };
const MAX_TYPES = 2;
const FRAME = { alpha: 0.75, lineWidth: 1 };
const DEFEATED = { tint: 0x555566, alpha: 0.5 };
const COOLDOWN = { color: 0x000000, alpha: 0.6 };
const EMPTY_TEXTURE = '__DEFAULT';
const FULL = 1;

function createChip(scene, left, y) {
  return {
    box: scene.add.rectangle(left, y, CHIP.width, CHIP.height, FILLS.unknownType).setOrigin(0),
    label: scene.add.text(left + CHIP.width / 2, y + CHIP.height / 2, '', TEXT_STYLES.chip).setOrigin(0.5),
  };
}

function createSlot(scene, x, y) {
  const left = x + PORTRAIT.inset;
  const infoX = x + INFO_X;
  const portraitY = y + PORTRAIT.inset;
  const chips = Array.from({ length: MAX_TYPES }, (unused, index) =>
    createChip(scene, left, y + ROWS.firstChip + index * ROWS.chipSpacing),
  );
  const parts = {
    frame: scene.add.rectangle(x, y, SLOT.width, SLOT.height, FILLS.panel, FRAME.alpha).setOrigin(0),
    portrait: scene.add.image(left, portraitY, EMPTY_TEXTURE).setOrigin(0).setScale(PORTRAIT.scale),
    cooldown: scene.add.rectangle(left, portraitY, PORTRAIT.size, PORTRAIT.size, COOLDOWN.color, COOLDOWN.alpha).setOrigin(0),
    key: scene.add.text(infoX, y + ROWS.key, '', TEXT_STYLES.body),
    health: scene.add.text(infoX, y + ROWS.health, '', TEXT_STYLES.body),
    track: scene.add.rectangle(infoX, y + ROWS.bar, BAR.width, BAR.height, FILLS.barTrack).setOrigin(0),
    bar: scene.add.rectangle(infoX, y + ROWS.bar, BAR.width, BAR.height, FILLS.barFill).setOrigin(0),
    name: scene.add.text(left, y + ROWS.name, '', TEXT_STYLES.body),
  };
  return { parts, chips, pokemonId: null };
}

function setSlotVisible(slot, visible) {
  Object.values(slot.parts).forEach((part) => part.setVisible(visible));
  slot.chips.forEach((chip) => {
    chip.box.setVisible(visible);
    chip.label.setVisible(visible);
  });
}

function paintChips(slot, pokemon, typeChart) {
  slot.chips.forEach((chip, index) => {
    const type = pokemon.types[index];
    chip.box.setVisible(Boolean(type));
    chip.label.setVisible(Boolean(type));
    if (!type) return;
    chip.box.setFillStyle(typeFillOf(typeChart, type));
    chip.label.setText(typeChart[type].name);
  });
}

function paintDefeated(slot, defeated) {
  const { portrait, health, name } = slot.parts;
  if (defeated) portrait.setTint(DEFEATED.tint);
  else portrait.clearTint();
  const alpha = defeated ? DEFEATED.alpha : FULL;
  [portrait, health, name, ...slot.chips.flatMap((chip) => [chip.box, chip.label])].forEach((part) => part.setAlpha(alpha));
  health.setColor(defeated ? COLORS.muted : COLORS.text);
}

export function createTeamPanel(scene, config) {
  const { x, y, slotCount, portraits, pokedex, text } = config;
  const slots = Array.from({ length: slotCount }, (unused, index) =>
    createSlot(scene, x, y + index * (SLOT.height + SLOT.gap)),
  );
  let view = null;

  function showPortrait(slot, pokemon) {
    slot.parts.portrait.setVisible(false);
    portraits.request(pokemon, (textureKey) => {
      if (slot.pokemonId === pokemon.id) slot.parts.portrait.setTexture(textureKey).setVisible(true);
    });
  }

  function drawMember(slot, member, index) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const isLeader = index === view.leader;
    const { frame, key, health, bar, name } = slot.parts;
    setSlotVisible(slot, true);
    if (slot.pokemonId !== pokemon.id) {
      slot.pokemonId = pokemon.id;
      showPortrait(slot, pokemon);
    }
    frame.setStrokeStyle(FRAME.lineWidth, isLeader ? FILLS.selection : FILLS.divider);
    key.setText(fillTemplate(text.slotKey, { key: index + 1 })).setColor(isLeader ? COLORS.highlight : COLORS.text);
    health.setText(fillTemplate(text.slotHealth, member));
    bar.setScale(member.max > 0 ? member.current / member.max : 0, 1);
    name.setText(pokemon.name);
    paintChips(slot, pokemon, pokedex.typeChart);
    paintDefeated(slot, member.defeated);
  }

  function draw(nextView) {
    view = nextView;
    slots.forEach((slot, index) => {
      const member = view?.members[index];
      if (member) drawMember(slot, member, index);
      else setSlotVisible(slot, false);
    });
  }

  function updateCooldowns(now) {
    if (!view) return;
    const remaining = Math.max(0, view.switchReadyAt - now);
    const ratio = Math.min(FULL, remaining / view.switchCooldownMs);
    slots.forEach((slot, index) => {
      const member = view.members[index];
      const cooling = Boolean(member) && !member.defeated && index !== view.leader && ratio > 0;
      slot.parts.cooldown.setVisible(cooling).setScale(1, ratio);
    });
  }

  draw(null);
  return { draw, updateCooldowns };
}
