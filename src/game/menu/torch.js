import { FLAME_ANIMATION, KIT_TEXTURE } from '../assets/kitArt.js';
import { AMBIENT_LOOPS, FILLS } from '../ui/theme.js';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { centerOfArea, layoutOf } from '../ui/viewport.js';

const TORCHES = { rise: 31, offsets: [-364, -228, 44, 180, 316] };
const FLAME_OFFSET = 1;
const GLOW = { rise: 12, radius: 62, alpha: 0.3, lowAlpha: 0.72, additive: 'ADD' };
const EMBERS = { width: 10, height: 34, count: 5, speed: 9, lifeMs: 1500 };
const HALF = 2;
const TRANSPARENT = 0;
const FOREVER = -1;

function addGlow(scene, { x, y, delay }) {
  const glow = scene.add
    .graphics()
    .setPosition(x, y - GLOW.rise)
    .setBlendMode(GLOW.additive);
  glow.fillRadialGradient(0, 0, 0, GLOW.radius, [
    { color: FILLS.lantern.glow, alpha: GLOW.alpha, offset: 0 },
    { color: FILLS.lantern.glow, alpha: TRANSPARENT, offset: 1 },
  ]);
  glow.fillCircle(0, 0, GLOW.radius);
  if (usesReducedEffects(scene)) return;
  scene.tweens.add({
    targets: glow,
    alpha: GLOW.lowAlpha,
    duration: AMBIENT_LOOPS.lanternFlicker,
    delay,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: FOREVER,
  });
}

function addTorch(scene, { x, y, index, effects }) {
  scene.add.image(x, y, KIT_TEXTURE, 'sconce').setOrigin(0.5, 0);
  const flame = scene.add.sprite(x, y + FLAME_OFFSET, KIT_TEXTURE, 'flame-0').setOrigin(0.5, 1);
  flame.play({ key: FLAME_ANIMATION, startFrame: (index * HALF) % HALF ** HALF });
  addGlow(scene, { x, y, delay: (index * AMBIENT_LOOPS.lanternFlicker) / HALF });
  const area = { x: x - EMBERS.width / HALF, y: y - EMBERS.height, ...EMBERS };
  effects?.dust(area, { ...EMBERS, color: FILLS.lantern.core, depth: 0 });
}

export function addTorches(scene, { effects = null } = {}) {
  const center = centerOfArea(layoutOf(scene));
  TORCHES.offsets.forEach((offset, index) =>
    addTorch(scene, { x: center.x + offset, y: center.y - TORCHES.rise, index, effects }),
  );
}
