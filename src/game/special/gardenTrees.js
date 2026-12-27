import { REWARD_KINDS } from '../../core/dungeon/rewards.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { centerPosition } from '../rooms/placement.js';
import { rewardLook } from '../run/rewardDrop.js';
import { fillTemplate } from '../ui/format.js';
import { describeEffects } from '../ui/itemText.js';
import { showNotice } from '../ui/notice.js';
import { createBerryTree } from './berryTree.js';
import { nearestSpot } from './nearestSpot.js';
import { createPrompt } from './prompt.js';

const PROMPT_DROP = 8;

export function createGardenTrees(scene, context) {
  const { flow, pokedex, balance, room, effects, audio, text, squad } = context;
  const { interactDistance, garden } = balance.specialRooms;
  const center = centerPosition(room, balance.actor.feet);
  const prompt = createPrompt(scene);
  const planted = flow.special.gardenBerries();
  const trees = planted.map(plantTree);
  let ripe = trees.filter((tree, index) => !planted[index].isHarvested);

  function plantTree({ id, isHarvested }, index) {
    const step = index - (planted.length - 1) / 2;
    const look = rewardLook(REWARD_KINDS.item, id, context);
    return createBerryTree(scene, {
      spot: { x: center.x + step * garden.spacing, y: center.y },
      berryId: id,
      look,
      scale: { tree: garden.treeScale, berry: balance.itemDrop.scale },
      isHarvested,
      onFallen: (spot) => effects.reward(spot, look.color),
    });
  }

  function describe({ berryId }) {
    const berry = pokedex.getItem(berryId);
    const effect = describeEffects(berry, { text, typeChart: pokedex.typeChart });
    return fillTemplate(text.run.garden.prompt, { name: berry.name, effect });
  }

  function harvest(tree) {
    ripe = ripe.filter((other) => other !== tree);
    flow.special.harvestBerry(tree.berryId);
    tree.harvest();
    prompt.hide();
    audio.play(SOUND_EVENTS.itemFound);
    showNotice(scene, tree.look.notice);
  }

  return {
    update(actor) {
      const tree = nearestSpot(ripe, actor, interactDistance);
      if (tree) prompt.show({ x: tree.x, y: tree.y + PROMPT_DROP }, describe(tree));
      else prompt.hide();
    },
    interact() {
      const tree = nearestSpot(ripe, squad.fighter.actor, interactDistance);
      if (tree) harvest(tree);
    },
  };
}
