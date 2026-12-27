import { distanceBetween } from '../../core/combat/geometry.js';
import { REWARD_KINDS } from '../../core/dungeon/rewards.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { centerPosition } from '../rooms/placement.js';
import { rewardLook } from '../run/rewardDrop.js';
import { fillTemplate } from '../ui/format.js';
import { describeEffects } from '../ui/itemText.js';
import { showNotice } from '../ui/notice.js';
import { createPedestal } from './pedestal.js';
import { createPrompt } from './prompt.js';

const PROMPT_DROP = 8;

export function createTreasureStands(scene, context) {
  const { flow, pokedex, balance, room, effects, audio, text, squad } = context;
  const { interactDistance, treasure } = balance.specialRooms;
  const center = centerPosition(room, balance.actor.feet);
  const prompt = createPrompt(scene);
  const offers = flow.special.treasureOffers();
  let stands = offers.map((id, index) => createStand(id, index - (offers.length - 1) / 2));

  function createStand(id, step) {
    const look = rewardLook(REWARD_KINDS.item, id, context);
    const spot = { x: center.x + step * treasure.spacing, y: center.y };
    return { id, look, ...createPedestal(scene, { spot, look, scale: balance.itemDrop.scale }) };
  }

  function nearest(actor) {
    const near = stands.filter((stand) => distanceBetween(actor, stand) <= interactDistance);
    return near.length === 0
      ? null
      : near.reduce((best, stand) =>
          distanceBetween(actor, stand) < distanceBetween(actor, best) ? stand : best,
        );
  }

  function describe({ id }) {
    const item = pokedex.getItem(id);
    const effect = describeEffects(item, { text, typeChart: pokedex.typeChart });
    return fillTemplate(text.run.treasure.prompt, { name: item.name, effect });
  }

  function take({ id, look, x, y }) {
    flow.special.takeTreasure(id);
    stands.forEach((stand) => stand.clear());
    stands = [];
    prompt.hide();
    effects.reward({ x, y }, look.color);
    audio.play(SOUND_EVENTS.itemFound);
    showNotice(scene, look.notice);
  }

  return {
    update(actor) {
      const stand = nearest(actor);
      if (stand) prompt.show({ x: stand.x, y: stand.y + PROMPT_DROP }, describe(stand));
      else prompt.hide();
    },
    interact() {
      const stand = nearest(squad.fighter.actor);
      if (stand) take(stand);
    },
  };
}
