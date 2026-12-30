import Phaser from 'phaser';
import { isTouching, watchTouching } from '../../../platform/touchMode.js';
import { STICKS } from '../../../platform/touchSticks.js';
import { SIDE_PANEL_WIDTH } from '../theme.js';
import { typeFillOf } from '../typeChip.js';
import { coverOf } from '../viewport.js';
import { STICK_RADIUS, createStickView } from './stickView.js';
import { createTouchButton } from './touchButton.js';

const ACTION = { width: 38, height: 38, radius: 19 };
const TOOL = { width: 38, height: 24, radius: 4 };
const TOOL_COLUMNS = 2;
const LAYOUT = {
  stickInset: 44,
  stickY: 288,
  actionY: 218,
  actionInsets: [22, 64],
  toolInsets: [64, 22],
  toolY: 112,
  toolSpacing: 30,
};
const TYPE_LINE_WIDTH = 3;
const SCREEN_HALVES = 2;

function createSwapButton(scene, { sticks, typeChart, onChoose }) {
  const labelOf = (slot) => String(slot + 1);
  let shownSlots = null;
  const button = createTouchButton(scene, {
    ...ACTION,
    label: labelOf(sticks.attackSlot()),
    onPress: () => choose((sticks.attackSlot() + 1) % shownSlots.length),
  });

  function choose(slot) {
    sticks.chooseAttack(slot);
    button.setLabel(labelOf(slot));
    button.setBorder(typeFillOf(typeChart, shownSlots[slot].attack.type), TYPE_LINE_WIDTH);
    onChoose(slot);
  }

  return {
    ...button,
    show(slots) {
      if (slots === shownSlots) return;
      shownSlots = slots;
      choose(Math.min(sticks.attackSlot(), slots.length - 1));
    },
    canSwap: () => shownSlots !== null && shownSlots.length > 1,
  };
}

function listenSticks(scene, sticks) {
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer, currentlyOver) => {
    if (!pointer.wasTouch || currentlyOver.length > 0) return;
    const isLeft = pointer.x < scene.scale.width / SCREEN_HALVES;
    const stick = isLeft ? STICKS.move : STICKS.aim;
    if (sticks.holdOf(stick)) return;
    sticks.hold(stick, pointer, STICK_RADIUS * scene.cameras.main.zoom);
  });
}

export function createTouchControls(scene, { sticks, typeChart, tools, interact, onChoose }) {
  const moveStick = createStickView(scene, { sticks, stick: STICKS.move });
  const aimStick = createStickView(scene, { sticks, stick: STICKS.aim });
  const swap = createSwapButton(scene, { sticks, typeChart, onChoose });
  const interactButton = interact && createTouchButton(scene, { ...ACTION, ...interact });
  const toolButtons = tools.map((tool) => createTouchButton(scene, { ...TOOL, ...tool }));
  const always = [interactButton, ...toolButtons].filter(Boolean);

  function layOut() {
    const cover = coverOf(scene);
    const right = cover.x + cover.width;
    const [interactInset, swapInset] = LAYOUT.actionInsets;
    moveStick.placeAt(SIDE_PANEL_WIDTH + LAYOUT.stickInset, LAYOUT.stickY);
    aimStick.placeAt(right - LAYOUT.stickInset, LAYOUT.stickY);
    interactButton?.placeAt(right - interactInset, LAYOUT.actionY);
    swap.placeAt(right - swapInset, LAYOUT.actionY);
    toolButtons.forEach((button, index) => {
      const row = Math.floor(index / TOOL_COLUMNS);
      const inset = LAYOUT.toolInsets[index % TOOL_COLUMNS];
      button.placeAt(right - inset, LAYOUT.toolY + row * LAYOUT.toolSpacing);
    });
  }

  function refresh() {
    const isShown = isTouching();
    [...moveStick.parts, ...aimStick.parts].forEach((part) => part.setVisible(isShown));
    always.forEach((button) => button.setVisible(isShown));
    swap.setVisible(isShown && swap.canSwap());
  }

  listenSticks(scene, sticks);
  layOut();
  refresh();
  scene.scale.on(Phaser.Scale.Events.RESIZE, layOut);
  const stopWatching = watchTouching(refresh);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    stopWatching();
    scene.scale.off(Phaser.Scale.Events.RESIZE, layOut);
  });

  return {
    update({ slots }) {
      if (!isTouching()) return;
      moveStick.update();
      aimStick.update();
      swap.show(slots);
      swap.setVisible(swap.canSwap());
    },
  };
}
