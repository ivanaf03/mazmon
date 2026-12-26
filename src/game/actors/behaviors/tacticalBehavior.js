import { angleBetween } from '../../../core/movement/direction.js';
import { feetOf } from '../../rooms/navigator.js';
import { createAttackChoice } from './chooseAttack.js';
import { createCircling } from './circleTarget.js';
import { createDodge } from './dodge.js';
import { createGuard } from './guardAlly.js';
import { createZoneExit } from './leaveZones.js';
import { atPace } from './pace.js';
import { createCover } from './takeCover.js';

export function tacticalBehavior(target, slots, { profile, tactics, meleeRange, ...tools }) {
  const { navigator } = tools;
  const [{ attack: primary }] = slots;
  const isMelee = primary.range <= meleeRange;
  const { lookahead } = tactics;
  const withRules = (rules) => ({ ...tools, rules: { lookahead, ...rules } });
  const choose = createAttackChoice(target, slots, {
    ...tools,
    lead: { ratio: profile.lead, maxDistance: tactics.leadMaxDistance },
  });
  const circling = createCircling(target, withRules(tactics.circle));
  const zoneExit = createZoneExit(withRules({ zoneReactionMs: profile.zoneReactionMs }));
  const dodge = profile.dodge && createDodge(withRules({ ...tactics.dodge, ...profile.dodge }));
  const guard = profile.guards && createGuard(target, withRules(tactics.guard));
  const cover = profile.hides && !isMelee && createCover(target, withRules(tactics.cover));

  function close(actor, pace) {
    return atPace(navigator.moveToward(feetOf(actor), feetOf(target), actor.movementMode), pace);
  }

  function engage(actor) {
    if (cover) cover.leave();
    if (isMelee) return close(actor, tactics.engagePace.melee);
    const pace = tactics.engagePace.ranged;
    const canShoot =
      !navigator.isInsideWall(feetOf(actor)) &&
      navigator.hasClearShot(actor, target, primary.obstacles);
    if (!canShoot) return close(actor, pace);
    return circling.moveOf(actor, { radius: primary.range * profile.rangeRatio, pace });
  }

  function waitTurn(actor) {
    const planned = (guard && guard.moveOf(actor)) || (cover && cover.moveOf(actor));
    if (planned) return planned;
    const radius = isMelee ? profile.waitingDistance : primary.range * profile.rangeRatio;
    return circling.moveOf(actor, { radius, pace: profile.waitPace });
  }

  function moveOf(actor) {
    const dodging = dodge && dodge.moveOf(actor);
    if (dodging) return dodging;
    if (actor.charging) return engage(actor);
    return zoneExit.moveOf(actor) ?? waitTurn(actor);
  }

  return {
    decide(actor) {
      const { attacks, aim } = choose(actor);
      return { move: moveOf(actor), faceAngle: angleBetween(actor, target), aim, attacks };
    },
  };
}
