import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';

export function rewardHeldClear(scene, { events, flow, squad, effects, text }) {
  function reviveTeam({ healthRatio, teamRatio }) {
    squad.heal(teamRatio);
    const revived = squad.reviveOne(healthRatio);
    if (revived) showNotice(scene, fillTemplate(text.run.itemRevival, { name: revived.name }));
  }

  events.on(COMBAT_EVENTS.roomCleared, () => {
    const { alive, held } = squad.fighter;
    if (!alive) return;
    const healing = held.find('healOnClear');
    const revival = held.find('reviveOnClear');
    if (healing) squad.healLeader(healing.healthRatio);
    if (revival) reviveTeam(revival);
    if (!healing && !revival) return;
    effects.heal(squad.fighter.actor);
    flow.recordTeam();
  });
}
