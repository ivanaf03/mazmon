import { berryTreeKeyFor } from '../assets/berryTrees.js';
import { floatForever } from '../run/itemDrop.js';
import { DURATIONS } from '../ui/theme.js';

const BERRY_GAP = 8;
const SHAKE = { degrees: 6, repeat: 1 };
const FALL_EASE = 'Bounce.easeOut';

export function createBerryTree(scene, { spot, berryId, look, scale, isHarvested, onFallen }) {
  const { x, y } = spot;
  const trunk = scene.add
    .image(x, y, berryTreeKeyFor(berryId))
    .setOrigin(0.5, 1)
    .setScale(scale.tree)
    .setDepth(y);
  const berry = isHarvested ? null : hangBerry();

  function hangBerry() {
    const image = scene.add
      .image(x, y - trunk.displayHeight - BERRY_GAP, look.textureKey)
      .setScale(scale.berry)
      .setDepth(y + 1);
    floatForever(scene, image);
    return image;
  }

  function shake() {
    scene.tweens.add({
      targets: trunk,
      angle: { from: -SHAKE.degrees, to: SHAKE.degrees },
      duration: DURATIONS.fast,
      yoyo: true,
      repeat: SHAKE.repeat,
      onComplete: () => trunk.setAngle(0),
    });
  }

  function dropBerry() {
    scene.tweens.killTweensOf(berry);
    scene.tweens.add({
      targets: berry,
      y,
      duration: DURATIONS.slow,
      ease: FALL_EASE,
      onComplete: () => {
        berry.destroy();
        onFallen({ x, y });
      },
    });
  }

  return {
    x,
    y,
    berryId,
    look,
    harvest() {
      shake();
      dropBerry();
    },
  };
}
