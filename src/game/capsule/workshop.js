import { capsuleKey } from './capsuleAssets.js';
import { CAPSULE_TEXTURES, WORKSHOP_LAMPS, WORKSHOP_SIZE } from './machineGeometry.js';
import { createLantern } from '../ui/lantern.js';
import { AMBIENT_LOOPS, CAPSULE_MACHINE } from '../ui/theme.js';

const DUST_DEPTH = 1;

export function createWorkshop(scene, { effects, rules }) {
  scene.add.image(0, 0, capsuleKey(CAPSULE_TEXTURES.workshop)).setOrigin(0);
  WORKSHOP_LAMPS.forEach((lamp, index) =>
    createLantern(scene, {
      ...lamp,
      delay: (index * AMBIENT_LOOPS.lanternFlicker) / WORKSHOP_LAMPS.length,
    }),
  );
  effects.dust(
    { x: 0, y: 0, ...WORKSHOP_SIZE },
    {
      color: CAPSULE_MACHINE.dust,
      count: rules.dustCount,
      speed: rules.dustSpeed,
      lifeMs: rules.dustLifeMs,
      depth: DUST_DEPTH,
    },
  );
}
