import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createRandom } from '../../core/random/rng.js';
import { showNotice } from '../ui/notice.js';
import { dropCoins } from './coinDrop.js';

function rollFor({ seed, floor, currentRoom }) {
  return createRandom(seed).channel(`amulet/${floor}/${currentRoom}`)();
}

export function rewardAmuletCoin(scene, { events, squad, run, saves, effects, amount, text }) {
  const luck = rollFor(run);
  events.on(COMBAT_EVENTS.roomCleared, () => {
    const { alive, held, actor } = squad.fighter;
    const amulet = held.find('coinOnClear');
    if (!alive || !amulet || luck >= amulet.chance) return;
    dropCoins(scene, { saves, effects, amount, from: { x: actor.x, y: actor.y } });
    showNotice(scene, text.run.amuletCoin);
  });
}
