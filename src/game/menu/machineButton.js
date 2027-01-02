import Phaser from 'phaser';
import { capsuleKey } from '../capsule/capsuleAssets.js';
import { CAPSULE_TEXTURES } from '../capsule/machineGeometry.js';
import { AMBIENT_LOOPS, FILLS } from '../ui/theme.js';

const FRAMES = { unlit: 0, lit: 1 };
const MACHINE_SCALE = 2;
const GLOW = { radius: 44, alpha: 0.4, lowAlpha: 0.35 };
const FOREVER = -1;
const TRANSPARENT = 0;

function addGlow(scene, { x, y }) {
  const glow = scene.add.graphics().setPosition(x, y);
  glow.fillRadialGradient(0, 0, 0, GLOW.radius, [
    { color: FILLS.warmLight.glow, alpha: GLOW.alpha, offset: 0 },
    { color: FILLS.warmLight.glow, alpha: TRANSPARENT, offset: 1 },
  ]);
  glow.fillCircle(0, 0, GLOW.radius);
  scene.tweens.add({
    targets: glow,
    alpha: GLOW.lowAlpha,
    duration: AMBIENT_LOOPS.machineGlow,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: FOREVER,
  });
}

export function createMachineButton(scene, { x, y, lit, onPress }) {
  if (lit) addGlow(scene, { x, y });
  const machine = scene.add
    .sprite(x, y, capsuleKey(CAPSULE_TEXTURES.mini), lit ? FRAMES.lit : FRAMES.unlit)
    .setScale(MACHINE_SCALE)
    .setInteractive({ useHandCursor: true });
  machine.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onPress);
  return machine;
}
