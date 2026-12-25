import Phaser from 'phaser';
import { setCrankRotation, toWorld } from './machineView.js';
import { MACHINE_PARTS } from './machineGeometry.js';
import { listenNavigation } from '../../platform/input.js';

const FULL_TURN = Math.PI * 2;
const CLICK_TOLERANCE = 0.2;

export function createPressGate(scene, lockMs) {
  let unlockAt = 0;
  return {
    accept() {
      if (scene.time.now < unlockAt) return false;
      unlockAt = scene.time.now + lockMs;
      return true;
    },
  };
}

function pointerAngle(view, pointer) {
  const pivot = toWorld(view, MACHINE_PARTS.crank);
  return Math.atan2(pointer.worldY - pivot.y, pointer.worldX - pivot.x);
}

function listenCrank(view, { commitTurn, canTurn, onCrank }) {
  const { crank } = view;
  const drag = { last: 0, turned: 0, committed: false };
  crank.setInteractive({ draggable: true, useHandCursor: true });
  crank.on(Phaser.Input.Events.GAMEOBJECT_DRAG_START, (pointer) => {
    Object.assign(drag, { last: pointerAngle(view, pointer), turned: 0, committed: false });
  });
  crank.on(Phaser.Input.Events.GAMEOBJECT_DRAG, (pointer) => {
    if (drag.committed || !canTurn()) return;
    const angle = pointerAngle(view, pointer);
    const step = Phaser.Math.Angle.Wrap(angle - drag.last);
    drag.last = angle;
    drag.turned = Math.max(0, drag.turned + step);
    setCrankRotation(view, drag.turned);
    if (drag.turned < commitTurn * FULL_TURN) return;
    drag.committed = true;
    onCrank();
  });
  const wasClick = () => !drag.committed && drag.turned < CLICK_TOLERANCE;
  crank.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (wasClick()) onCrank();
  });
  crank.on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, () => {
    if (!wasClick() && canTurn()) setCrankRotation(view, 0);
  });
}

export function listenCapsuleControls(
  scene,
  { view, commitTurn, canTurn, onPress, onHelp, onConfirm },
) {
  listenCrank(view, { commitTurn, canTurn, onCrank: () => onPress({ allowStart: true }) });
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer, currentlyOver) => {
    if (currentlyOver.length === 0) onPress({ allowStart: false });
  });
  const stop = listenNavigation(scene.input.keyboard, { confirm: onConfirm, help: onHelp });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
}
