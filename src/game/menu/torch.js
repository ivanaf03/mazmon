import { KIT_TEXTURE } from '../assets/kitArt.js';
import { shakeLikeCapture } from '../ui/pokeBall.js';
import { AMBIENT_LOOPS, CAPSULE_ART, FILLS } from '../ui/theme.js';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { centerOfArea, layoutOf } from '../ui/viewport.js';

const TORCHES = { rise: 31, offsets: [-364, -228, 44, 180, 316] };
const BALL_OFFSET = 2;
const GLOW = { rise: 8, radius: 62, alpha: 0.3, lowAlpha: 0.72, additive: 'ADD' };
const SPARKS = { width: 10, height: 30, count: 4, speed: 7, lifeMs: 1500 };
const HALF = 2;
const TRANSPARENT = 0;
const FOREVER = -1;

function addGlow(scene, { x, y, delay }) {
  const glow = scene.add
    .graphics()
    .setPosition(x, y - GLOW.rise)
    .setBlendMode(GLOW.additive);
  glow.fillRadialGradient(0, 0, 0, GLOW.radius, [
    { color: FILLS.warmLight.glow, alpha: GLOW.alpha, offset: 0 },
    { color: FILLS.warmLight.glow, alpha: TRANSPARENT, offset: 1 },
  ]);
  glow.fillCircle(0, 0, GLOW.radius);
  if (usesReducedEffects(scene)) return;
  scene.tweens.add({
    targets: glow,
    alpha: GLOW.lowAlpha,
    duration: AMBIENT_LOOPS.lightFlicker,
    delay,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: FOREVER,
  });
}

function addTorch(scene, { x, y, index, effects }) {
  const delay = (index * AMBIENT_LOOPS.ballRock) / TORCHES.offsets.length;
  scene.add.image(x, y, KIT_TEXTURE, 'sconce').setOrigin(0.5, 0);
  const ball = scene.add.image(x, y + BALL_OFFSET, KIT_TEXTURE, 'sconce-ball').setOrigin(0.5, 1);
  shakeLikeCapture(scene, ball, { delay });
  addGlow(scene, { x, y, delay: (index * AMBIENT_LOOPS.lightFlicker) / HALF });
  const area = { x: x - SPARKS.width / HALF, y: y - SPARKS.height, ...SPARKS };
  effects?.dust(area, { ...SPARKS, color: CAPSULE_ART.ball.button.lit, depth: 0 });
}

export function addTorches(scene, { effects = null } = {}) {
  const center = centerOfArea(layoutOf(scene));
  TORCHES.offsets.forEach((offset, index) =>
    addTorch(scene, { x: center.x + offset, y: center.y - TORCHES.rise, index, effects }),
  );
}
