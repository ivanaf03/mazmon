import { addStatus, healCombatant } from '../../core/combat/combatant.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { drawBeam } from '../attacks/drawing.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';

const ZAP_WIDTH = 1;

function livingFighter(fighters, id) {
  const fighter = fighters.get(id);
  return fighter?.alive ? fighter : null;
}

function chainTargets(fighters, outcome) {
  const attacker = fighters.get(outcome.attackerId);
  const from = fighters.get(outcome.fromId);
  return fighters
    .foesOf(attacker)
    .filter((foe) => foe !== from && foe.alive)
    .map((foe) => ({ foe, distance: distanceBetween(from.actor, foe.actor) }))
    .filter(({ distance }) => distance <= outcome.radius)
    .sort((first, second) => first.distance - second.distance)
    .slice(0, outcome.targets)
    .map(({ foe }) => foe);
}

export function createOutcomeHandlers(context) {
  const { fighters, combat, flashes, colorOf, visuals, effects, now } = context;

  function zap(from, to, attack) {
    const style = { color: colorOf(attack.type), alpha: 1, width: ZAP_WIDTH };
    flashes.show((graphics) => drawBeam(graphics, from.actor, to.actor, style), visuals.flashMs);
  }

  return {
    applyStatus({ targetId, effect }) {
      const target = livingFighter(fighters, targetId);
      const adapted = target?.adaptStatus ? target.adaptStatus(effect) : effect;
      if (!target || !adapted) return;
      target.combatant = addStatus(target.combatant, adapted);
      const color = FEEDBACK_COLORS.statuses[adapted.id];
      if (color !== undefined) effects.status(target.actor, color);
    },
    heal({ targetId, amount }) {
      const target = livingFighter(fighters, targetId);
      if (!target) return;
      target.combatant = healCombatant(target.combatant, amount);
      effects.heal(target.actor);
    },
    push({ targetId, origin, speed, durationMs }) {
      const target = livingFighter(fighters, targetId);
      if (target?.knockback) target.actor.knockBack(origin, { speed, durationMs }, now());
    },
    chain(outcome) {
      const attacker = fighters.get(outcome.attackerId);
      const from = fighters.get(outcome.fromId);
      for (const target of chainTargets(fighters, outcome)) {
        zap(from, target, outcome.attack);
        combat.hurt(attacker, target, outcome.amount);
      }
    },
  };
}
