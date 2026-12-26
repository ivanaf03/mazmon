import Phaser from 'phaser';
import { angleToFacing } from '../../../core/movement/direction.js';
import { animationKey, resolveAction } from '../../actors/animations.js';
import { headOffsetFor, spriteDataFor, textureKeyFor } from '../../assets/pokemonSprites.js';
import { usesReducedEffects } from '../../ui/reducedEffects.js';
import { DURATIONS } from '../../ui/theme.js';
import { layoutOf } from '../../ui/viewport.js';
import { stageCenter } from './slash.js';

const TOWARD_SPEECH = Math.PI / 4;
const SPOT_RATIO = 0.27;
const SIZE = { height: 144, width: 300, minimumScale: 2, maximumScale: 6 };
const ECHOES = [
  { offset: -44, alpha: 0.18 },
  { offset: -22, alpha: 0.35 },
];
const ECHO_START_OFFSET = -160;
const ENTER_EASE = 'Cubic.easeOut';
const LEAVE_EASE = 'Cubic.easeIn';
const FOREVER = -1;
const IDLE = 'idle';

function scaleOf(headOffset, { frameWidth }) {
  const fitting = Math.min(SIZE.height / headOffset, SIZE.width / frameWidth);
  return Phaser.Math.Clamp(Math.floor(fitting), SIZE.minimumScale, SIZE.maximumScale);
}

export function createPerformer(scene, { pokemon, color }) {
  const textureKey = textureKeyFor(pokemon.id);
  const spriteData = spriteDataFor(scene, textureKey);
  const facing = angleToFacing(TOWARD_SPEECH, spriteData.directions);
  const idleFrame = spriteData.animations[resolveAction(spriteData, IDLE)];
  const headOffset = headOffsetFor(scene, textureKey);
  const scale = scaleOf(headOffset, idleFrame);
  const middleY = Math.round((headOffset * scale) / 2);
  const { width } = layoutOf(scene);
  const spot = { x: Math.round(width * SPOT_RATIO), y: stageCenter(scene).y };
  const addCopy = () =>
    scene.add.sprite(0, middleY, textureKey).setScale(scale).setFlipX(facing.flipX);
  const echoes = (usesReducedEffects(scene) ? [] : ECHOES).map((style) => ({
    ...style,
    sprite: addCopy().setTint(color).setTintMode(Phaser.TintModes.FILL).setAlpha(style.alpha),
  }));
  const sprite = addCopy();
  const copies = [...echoes.map((echo) => echo.sprite), sprite];
  const body = scene.add.container(-width / 2, spot.y, copies);
  const keyOf = (action) => animationKey(textureKey, resolveAction(spriteData, action), facing.row);

  return {
    body,
    spot,
    enter(onLanded) {
      scene.tweens.add({
        targets: body,
        x: spot.x,
        duration: DURATIONS.slow,
        ease: ENTER_EASE,
        onComplete: onLanded,
      });
      echoes.forEach((echo) =>
        scene.tweens.add({
          targets: echo.sprite,
          x: { from: ECHO_START_OFFSET, to: echo.offset },
          duration: DURATIONS.slow,
          delay: DURATIONS.fast,
          ease: ENTER_EASE,
        }),
      );
    },
    leave() {
      scene.tweens.killTweensOf(body);
      scene.tweens.add({
        targets: body,
        x: -width / 2,
        alpha: 0,
        duration: DURATIONS.medium,
        ease: LEAVE_EASE,
        onComplete: () => body.destroy(),
      });
    },
    loop: (action) => copies.forEach((copy) => copy.play({ key: keyOf(action), repeat: FOREVER })),
    playOnce: (action) => copies.forEach((copy) => copy.play({ key: keyOf(action), repeat: 0 })),
    playThenIdle: (action) =>
      copies.forEach((copy) => copy.play({ key: keyOf(action), repeat: 0 }).chain(keyOf(IDLE))),
    darken: (fill) => sprite.setTint(fill).setTintMode(Phaser.TintModes.FILL),
    tint: (fill) => sprite.setTint(fill).setTintMode(Phaser.TintModes.MULTIPLY),
    clearTint: () => sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY),
    hideEchoes: () =>
      scene.tweens.add({
        targets: echoes.map((echo) => echo.sprite),
        alpha: 0,
        duration: DURATIONS.medium,
      }),
  };
}
