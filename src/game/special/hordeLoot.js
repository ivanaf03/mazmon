import { distanceBetween } from '../../core/combat/geometry.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { shakeCamera } from '../effects/cameraEffects.js';
import { centerPosition, openPositionsNear } from '../rooms/placement.js';
import { floatForever } from '../run/itemDrop.js';
import { rewardLook } from '../run/rewardDrop.js';
import { showNotice } from '../ui/notice.js';
import { DURATIONS } from '../ui/theme.js';
import { createPrompt } from './prompt.js';

const SHAKE_INTENSITY = 0.004;
const PROMPT_DROP = 10;

export function createHordeLoot(scene, context) {
  const { flow, squad, balance, room, effects, audio, text, springAmbush } = context;
  if (flow.isCleared()) return null;
  const { interactDistance, horde } = balance.specialRooms;
  const center = centerPosition(room, balance.actor.feet);
  const prompt = createPrompt(scene);
  const drops = flow.roomDrops();
  const row = drops.map((drop, index) => ({
    x: center.x + (index - (drops.length - 1) / 2) * horde.lootSpacing,
    y: center.y,
  }));
  const spots = openPositionsNear(room, row, balance.actor.feet);
  let loot = drops.map(({ kind, id }, index) => {
    const { textureKey } = rewardLook(kind, id, context);
    const { x, y } = spots[index];
    const image = scene.add.image(x, y, textureKey).setScale(balance.itemDrop.scale).setDepth(y);
    floatForever(scene, image);
    return image;
  });

  function isNear(actor) {
    return loot.length > 0 && distanceBetween(actor, center) <= interactDistance;
  }

  function spring() {
    loot.forEach((image) => {
      effects.puff(image, { color: room.tones.dustColor });
      image.destroy();
    });
    loot = [];
    prompt.hide();
    flow.springFight();
    springAmbush();
    audio.play(SOUND_EVENTS.bossWarning);
    shakeCamera(scene, DURATIONS.medium, SHAKE_INTENSITY);
    showNotice(scene, text.run.horde.sprung);
  }

  return {
    update(actor) {
      if (isNear(actor))
        prompt.show({ x: center.x, y: center.y + PROMPT_DROP }, text.run.horde.prompt);
      else prompt.hide();
    },
    interact() {
      if (isNear(squad.fighter.actor)) spring();
    },
  };
}
