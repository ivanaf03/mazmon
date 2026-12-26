import Phaser from 'phaser';
import { FULL_TURN } from './crankRig.js';
import { MACHINE_PARTS } from './machineGeometry.js';
import { toWorld } from './machineView.js';

const CLICK_TOLERANCE = 0.2;
const WRONG_WAY_ANGLE = 0.9;
const GRAB_SCALE = 1.2;

function pointerAngle(view, pointer) {
  const pivot = toWorld(view, MACHINE_PARTS.crank);
  return Math.atan2(pointer.worldY - pivot.y, pointer.worldX - pivot.x);
}

export function listenCrankDrag(
  scene,
  { view, rig, followMs, canTurn, onBlocked, onGrab, onClick, onWrongWay, onTurned },
) {
  const { zone, knob } = view.crank;
  const drag = { held: false, last: 0, target: 0, moved: 0, backwards: 0 };

  function letGo() {
    drag.held = false;
    knob.setScale(1);
  }

  function grab(pointer) {
    if (!canTurn()) {
      onBlocked();
      return;
    }
    rig.hold();
    knob.setScale(GRAB_SCALE);
    const last = pointerAngle(view, pointer);
    Object.assign(drag, { held: true, last, target: rig.angle(), moved: 0, backwards: 0 });
    onGrab();
  }

  function warnWrongWay(step) {
    drag.backwards = Math.max(0, drag.backwards - step);
    if (drag.backwards < WRONG_WAY_ANGLE) return;
    drag.backwards = 0;
    onWrongWay();
  }

  function turn(pointer) {
    if (!drag.held || !canTurn()) return;
    const angle = pointerAngle(view, pointer);
    const step = Phaser.Math.Angle.Wrap(angle - drag.last);
    drag.last = angle;
    drag.moved += Math.abs(step);
    drag.target = Phaser.Math.Clamp(drag.target + step, rig.lockedAngle(), FULL_TURN);
    warnWrongWay(step);
    if (drag.target < FULL_TURN) return;
    letGo();
    onTurned();
  }

  function release() {
    if (!drag.held) return;
    letGo();
    if (!canTurn()) return;
    if (drag.moved < CLICK_TOLERANCE) onClick();
    else rig.settle();
  }

  function follow(time, delta) {
    if (!drag.held || !canTurn()) return;
    const pull = 1 - Math.exp(-delta / followMs);
    rig.pose(rig.angle() + (drag.target - rig.angle()) * pull);
  }

  zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, grab);
  zone.on(Phaser.Input.Events.GAMEOBJECT_DRAG, turn);
  zone.on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, release);
  zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, release);
  scene.events.on(Phaser.Scenes.Events.UPDATE, follow);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.UPDATE, follow),
  );
}
