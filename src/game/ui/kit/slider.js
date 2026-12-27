import Phaser from 'phaser';
import { FILLS } from '../theme.js';

const TRACK_HEIGHT = 4;
const HANDLE = { width: 5, height: 11 };
const HIT = { height: 14, overhang: 4 };

export function createSlider(scene, config) {
  const { x: left, y, width, minimum, maximum, value, onChange, onRelease, onHover } = config;
  const { handleHeight = HANDLE.height, hitHeight = HIT.height } = config;
  const track = scene.add
    .rectangle(left, y, width, TRACK_HEIGHT, FILLS.barTrack)
    .setOrigin(0, 0.5)
    .setStrokeStyle(1, FILLS.border);
  const fill = scene.add.rectangle(left, y, width, TRACK_HEIGHT, FILLS.accent).setOrigin(0, 0.5);
  const handle = scene.add.rectangle(left, y, HANDLE.width, handleHeight, FILLS.silk);
  const hitArea = scene.add
    .rectangle(left - HIT.overhang, y, width + HIT.overhang * 2, hitHeight)
    .setOrigin(0, 0.5)
    .setInteractive({ useHandCursor: true, draggable: true });
  let current = value;

  function draw() {
    const ratio = (current - minimum) / (maximum - minimum);
    fill.setScale(ratio, 1);
    handle.setX(left + ratio * width);
  }

  function set(next) {
    const rounded = Phaser.Math.Clamp(Math.round(next), minimum, maximum);
    if (rounded === current) return;
    current = rounded;
    draw();
    onChange(current);
  }

  function followPointer(pointer) {
    const { x } = pointer.positionToCamera(scene.cameras.main);
    set(minimum + ((x - left) / width) * (maximum - minimum));
  }

  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, followPointer);
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_DRAG, followPointer);
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, () => onRelease?.());
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover?.());
  draw();

  return { parts: [track, fill, handle, hitArea], changeBy: (step) => set(current + step) };
}
