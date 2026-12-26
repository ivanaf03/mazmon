import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';

const PLAYER_TEAM = 'player';
const FULL_PERCENT = 100;

export function rewardCleanClear(scene, { events, squad, ratio, text, effects }) {
  let hit = false;
  events.on(COMBAT_EVENTS.hurt, ({ target }) => {
    if (target.team === PLAYER_TEAM) hit = true;
  });
  events.on(COMBAT_EVENTS.roomCleared, () => {
    if (hit || !squad.fighter.alive) return;
    squad.heal(ratio);
    effects.heal(squad.fighter.actor);
    const percent = formatPercent(ratio * FULL_PERCENT, text);
    showNotice(scene, fillTemplate(text.run.cleanClear, { percent }));
  });
}
