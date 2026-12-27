import Phaser from 'phaser';
import { angleToFacing } from '../../../core/movement/direction.js';
import { animationKey, resolveAction } from '../../actors/animations.js';
import { headOffsetFor, spriteDataFor, textureKeyFor } from '../../assets/pokemonSprites.js';
import { createStageActor } from '../../cinematic/stageActor.js';

const TOWARD_SPEECH = Math.PI / 4;
const SIZE = { height: 144, width: 300, minimumScale: 2, maximumScale: 6 };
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
  const { body, spot, sprite, copies, enter, leave, hideEchoes } = createStageActor(scene, {
    color,
    addCopy: () => scene.add.sprite(0, middleY, textureKey).setScale(scale).setFlipX(facing.flipX),
  });
  const keyOf = (action) => animationKey(textureKey, resolveAction(spriteData, action), facing.row);

  return {
    body,
    spot,
    enter,
    leave,
    hideEchoes,
    loop: (action) => copies.forEach((copy) => copy.play({ key: keyOf(action), repeat: FOREVER })),
    playOnce: (action) => copies.forEach((copy) => copy.play({ key: keyOf(action), repeat: 0 })),
    playThenIdle: (action) =>
      copies.forEach((copy) => copy.play({ key: keyOf(action), repeat: 0 }).chain(keyOf(IDLE))),
    darken: (fill) => sprite.setTint(fill).setTintMode(Phaser.TintModes.FILL),
    tint: (fill) => sprite.setTint(fill).setTintMode(Phaser.TintModes.MULTIPLY),
    clearTint: () => sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY),
  };
}
