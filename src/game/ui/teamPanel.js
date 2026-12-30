import Phaser from 'phaser';
import { itemKeyFor } from '../assets/items.js';
import { stoneKeyFor } from '../assets/stones.js';
import { isTouching } from '../../platform/touchMode.js';
import { fitText } from './fitText.js';
import { fillTemplate } from './format.js';
import { onClick } from './kit/click.js';
import { makeDraggable } from './kit/drag.js';
import { usesLargerText } from './largerText.js';
import { createMemberCard } from './memberCard.js';
import { createSlotGlow } from './slotGlow.js';
import { createSlotHealth } from './slotHealth.js';
import { TEAM_STATS_WIDTH, createTeamStats } from './teamStats.js';
import { createTeamStatsTab } from './teamStatsTab.js';
import { COLORS, DURATIONS, FILLS, SPACING, TEXT_STYLES } from './theme.js';
import { typeFillOf } from './typeChip.js';

const SLOT = { width: 68, height: 56, gap: 1 };
const PORTRAIT = { size: 24, scale: 0.6, inset: 2, top: 2 };
const INFO_X = 28;
const ROWS = { key: 12, name: 24, health: 34, bar: 49, experience: 53, stripes: 4 };
const LARGER_ROWS = { ...ROWS, key: 10, name: 21, health: 31 };
const EXPERIENCE = { width: 64, height: 2 };
const STONE = { x: 21, y: 8, scale: 0.5 };
const HELD = { x: 60, y: 18, scale: 0.5 };
const BERRY = { x: 60, y: 41, scale: 0.5 };
const LEVEL_BLINK = { alpha: 0.2, repeat: 3 };
const STRIPE = { width: 18, height: 3 };
const NAME_WIDTH = 66;
const MAX_TYPES = 2;
const FRAME = { alpha: 0.75 };
const DEFEATED = FILLS.team.defeated;
const COOLDOWN = FILLS.team.cooldown;
const EMPTY_TEXTURE = '__DEFAULT';
const FULL = 1;
const LINE = { normal: 1, target: 2 };
const DRAGGED_ALPHA = 0.35;
const DROP_MARGIN = 24;
const KEY_WIDTH = 24;

function createStripe(scene, left, y) {
  return scene.add
    .rectangle(left, y, STRIPE.width * MAX_TYPES, STRIPE.height, FILLS.unknownType)
    .setOrigin(0);
}

function createHeldIcon(scene, { x, y }, place) {
  return scene.add
    .image(x + place.x, y + place.y, EMPTY_TEXTURE)
    .setOrigin(0.5)
    .setScale(place.scale);
}

function createSlot(scene, { x, y, healthTemplate }) {
  const rows = usesLargerText(scene) ? LARGER_ROWS : ROWS;
  const left = x + PORTRAIT.inset;
  const infoX = x + INFO_X;
  const portraitY = y + PORTRAIT.top;
  const stripes = Array.from({ length: MAX_TYPES }, (unused, index) =>
    createStripe(scene, infoX, y + rows.stripes + index * (STRIPE.height + 1)),
  );
  const frame = scene.add
    .rectangle(x, y, SLOT.width, SLOT.height, FILLS.panel, FRAME.alpha)
    .setOrigin(0);
  const glow = createSlotGlow(scene, {
    slot: { x, y, width: SLOT.width, height: SLOT.height },
    portrait: { x: left, y: portraitY, size: PORTRAIT.size },
  });
  const parts = {
    frame,
    portrait: scene.add.image(left, portraitY, EMPTY_TEXTURE).setOrigin(0).setScale(PORTRAIT.scale),
    cooldown: scene.add
      .rectangle(left, portraitY, PORTRAIT.size, PORTRAIT.size, COOLDOWN.color, COOLDOWN.alpha)
      .setOrigin(0),
    health: createSlotHealth(scene, {
      x: left,
      textY: y + rows.health,
      barY: y + rows.bar,
      template: healthTemplate,
    }),
    experience: scene.add
      .rectangle(left, y + rows.experience, EXPERIENCE.width, EXPERIENCE.height, FILLS.lantern.core)
      .setOrigin(0),
    name: scene.add.text(left, y + rows.name, '', TEXT_STYLES.body),
    level: scene.add.text(infoX, y + rows.key, '', TEXT_STYLES.chip),
    stone: scene.add
      .image(x + STONE.x, y + STONE.y, EMPTY_TEXTURE)
      .setOrigin(0.5)
      .setScale(STONE.scale),
    held: createHeldIcon(scene, { x, y }, HELD),
    berry: createHeldIcon(scene, { x, y }, BERRY),
    key: scene.add.text(left, y + rows.key, '', TEXT_STYLES.chip),
  };
  return { parts, stripes, glow, pokemonId: null, shownLevel: null };
}

function setSlotVisible(slot, visible) {
  Object.values(slot.parts).forEach((part) => part.setVisible(visible));
  slot.stripes.forEach((stripe) => stripe.setVisible(visible));
}

function hideSlot(slot) {
  setSlotVisible(slot, false);
  slot.glow.show(null);
}

function paintStripes(slot, pokemon, typeChart) {
  slot.stripes.forEach((stripe, index) => {
    const type = pokemon.types[index];
    stripe.setVisible(Boolean(type));
    if (type) stripe.setFillStyle(typeFillOf(typeChart, type));
  });
}

function paintStone({ parts: { stone }, glow }, stoneType, typeChart) {
  stone.setVisible(stoneType !== null);
  glow.show(stoneType === null ? null : typeFillOf(typeChart, stoneType));
  if (stoneType !== null) stone.setTexture(stoneKeyFor(stoneType));
}

function paintHeld(icon, itemId) {
  icon.setVisible(itemId !== null);
  if (itemId !== null) icon.setTexture(itemKeyFor(itemId));
}

function paintDefeated(slot, defeated) {
  const { portrait, name } = slot.parts;
  if (defeated) portrait.setTint(DEFEATED.tint);
  else portrait.clearTint();
  const alpha = defeated ? DEFEATED.alpha : FULL;
  [portrait, name, ...slot.stripes].forEach((part) => part.setAlpha(alpha));
}

export function createTeamPanel(scene, config) {
  const { x, y, slotCount, portraits, pokedex, text: allText } = config;
  const { onSwap, onSwitch, onToggleStats } = config;
  const text = allText.run;
  const slotY = (index) => y + index * (SLOT.height + SLOT.gap);
  const slots = Array.from({ length: slotCount }, (unused, index) =>
    createSlot(scene, { x, y: slotY(index), healthTemplate: text.slotHealth }),
  );
  const card = createMemberCard(scene, {
    x: x + SLOT.width + SPACING.small,
    pokedex,
    text: allText,
  });
  const statsX = x + SLOT.width + SPACING.tiny;
  const stats = createTeamStats(scene, {
    x: statsX,
    rows: slots.map((slot, index) => ({ y: slotY(index), height: SLOT.height })),
    pokedex,
    text: allText,
  });
  const statsTab = createTeamStatsTab(scene, {
    closedX: statsX,
    openX: statsX + TEAM_STATS_WIDTH,
    y,
    onPress: onToggleStats,
  });
  let view = null;
  let areStatsOpen = false;
  let dragged = null;
  let target = null;

  function listenHover({ parts: { frame } }, index) {
    const subject = { y: slotY(index), member: () => view?.members[index] };
    frame.setInteractive({ useHandCursor: true });
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
      if (!areStatsOpen && !isTouching()) card.open(subject);
    });
    frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, card.close);
  }

  function listenTap({ parts: { frame } }, index) {
    onClick(frame, () => {
      if (isTouching() && view?.members[index]) onSwitch(index);
    });
  }

  function slotAt(point) {
    const index = Math.floor((point.y - y) / (SLOT.height + SLOT.gap));
    const isInColumn = point.x >= x && point.x <= x + SLOT.width + DROP_MARGIN;
    return isInColumn && view?.members[index] ? index : null;
  }

  function listenDrag({ parts: { frame, portrait } }, index) {
    makeDraggable(scene, frame, {
      ghost: () => ({ textureKey: portrait.texture.key, scale: 1 }),
      targetAt: slotAt,
      onStart() {
        dragged = index;
        card.close();
        paintFrames();
      },
      onAim(nextTarget) {
        target = nextTarget;
        paintFrames();
      },
      onEnd() {
        dragged = null;
        paintFrames();
      },
      onDrop(to) {
        if (to !== null && to !== index) onSwap({ from: index, to });
      },
    });
  }

  function paintFrames() {
    slots.forEach(({ parts: { frame, portrait } }, index) => {
      const isTarget = dragged !== null && index === target && index !== dragged;
      const isLit = isTarget || index === view?.leader;
      frame
        .setStrokeStyle(
          isTarget ? LINE.target : LINE.normal,
          isLit ? FILLS.selection : FILLS.divider,
        )
        .setFillStyle(isTarget ? FILLS.pressed : FILLS.panel, FRAME.alpha);
      const rest = view?.members[index]?.defeated ? DEFEATED.alpha : FULL;
      portrait.setAlpha(index === dragged ? DRAGGED_ALPHA : rest);
    });
  }

  function showPortrait(slot, pokemon) {
    slot.parts.portrait.setVisible(false);
    portraits.request(pokemon, (textureKey) => {
      if (slot.pokemonId === pokemon.id)
        slot.parts.portrait.setTexture(textureKey).setVisible(true);
    });
  }

  function blinkLevel({ level }) {
    scene.tweens.killTweensOf(level);
    scene.tweens.add({
      targets: level,
      alpha: { from: LEVEL_BLINK.alpha, to: FULL },
      duration: DURATIONS.fast,
      repeat: LEVEL_BLINK.repeat,
    });
  }

  function drawLevel(slot, member, isSameCreature) {
    const { level, experience } = slot.parts;
    level
      .setText(member.isMaxLevel ? text.maxLevel : fillTemplate(text.slotLevel, member))
      .setColor(member.isMaxLevel ? COLORS.highlight : COLORS.text);
    experience.setScale(member.experience, 1);
    if (isSameCreature && member.level > slot.shownLevel) blinkLevel(slot.parts);
    slot.shownLevel = member.level;
  }

  function drawMember(slot, member, index) {
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const isLeader = index === view.leader;
    const { key, health, name } = slot.parts;
    const isSameCreature = slot.pokemonId === pokemon.id;
    setSlotVisible(slot, true);
    if (!isSameCreature) {
      slot.pokemonId = pokemon.id;
      showPortrait(slot, pokemon);
    }
    fitText(key, text.slotKeys[index], KEY_WIDTH);
    key.setColor(isLeader ? COLORS.highlight : COLORS.text);
    health.show(member, { isLeader, isSameCreature });
    fitText(name, pokemon.name, NAME_WIDTH);
    drawLevel(slot, member, isSameCreature);
    paintStone(slot, member.stoneType, pokedex.typeChart);
    paintHeld(slot.parts.held, member.heldItem);
    paintHeld(slot.parts.berry, member.heldBerry);
    paintStripes(slot, pokemon, pokedex.typeChart);
    paintDefeated(slot, member.defeated);
  }

  function draw(nextView) {
    view = nextView;
    slots.forEach((slot, index) => {
      const member = view?.members[index];
      if (member) drawMember(slot, member, index);
      else hideSlot(slot);
    });
    paintFrames();
    stats.draw(view);
    statsTab.setVisible(view !== null);
    card.refresh();
  }

  function setStatsOpen(isOpen) {
    areStatsOpen = isOpen;
    stats.setOpen(isOpen);
    statsTab.setOpen(isOpen);
    if (isOpen) card.close();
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

  slots.forEach(listenHover);
  slots.forEach(listenDrag);
  slots.forEach(listenTap);
  draw(null);
  return { draw, updateCooldowns, setStatsOpen, refreshKeys: () => draw(view) };
}
