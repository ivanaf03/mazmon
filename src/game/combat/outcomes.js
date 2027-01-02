import {
  addStatus,
  cleanseCombatant,
  healCombatant,
  protectCombatant,
  wearCombatant,
} from '../../core/combat/combatant.js';
import {
  fighterEffects,
  healingMultiplier,
  resistedStatus,
} from '../../core/combat/held/heldEffects.js';
import { mitigatedDamage, unmitigatedDamage } from '../../core/combat/damage.js';
import { chainPath } from '../../core/combat/effects/chainPath.js';
import { drawBolt } from '../attacks/drawing.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';
import { createAreaOutcomes } from './areaOutcomes.js';
import { createShotOutcomes } from './shotOutcomes.js';

const ZAP_WIDTH = 1;
const PLAYER_TEAM = 'player';

function livingFighter(fighters, id) {
  const fighter = fighters.get(id);
  return fighter?.alive ? fighter : null;
}

function chainHops(fighters, outcome) {
  const attacker = fighters.get(outcome.attackerId);
  const from = fighters.get(outcome.fromId);
  const foeByActor = new Map(fighters.foesOf(attacker).map((foe) => [foe.actor, foe]));
  const others = [...foeByActor.keys()].filter((actor) => actor !== from.actor);
  return chainPath(from.actor, others, outcome).map((hop) => ({
    ...hop,
    foe: foeByActor.get(hop.to),
  }));
}

export function createOutcomeHandlers(context) {
  const { fighters, combat, flashes, colorOf, visuals, effects, now, rules, charms } = context;

  function zap(from, to, attack) {
    const style = { color: colorOf(attack.type), alpha: 1, width: ZAP_WIDTH };
    const [start, end] = [from, to].map(({ x, y }) => ({ x, y }));
    flashes.show((graphics) => drawBolt(graphics, start, end, style), visuals.flashMs);
  }

  function adaptedEffect(target, effect) {
    const resisted = resistedStatus(fighterEffects(target), effect);
    return resisted && target.adaptStatus ? target.adaptStatus(resisted) : resisted;
  }

  function fairPower({ team, combatant }, { tickMs, durationMs, maxStacks }, power) {
    if (team !== PLAYER_TEAM || maxStacks !== undefined) return power;
    const ticks = Math.max(1, Math.floor(durationMs / tickMs));
    const highest = Math.floor((combatant.health.max * rules.maxBurnRatio) / ticks);
    return Math.min(power, Math.max(rules.minimumDamage, highest));
  }

  function mitigatedEffect(target, effect) {
    if (effect.power === undefined) return effect;
    const power = mitigatedDamage(effect.power, target.combatant, rules);
    return { ...effect, power: fairPower(target, effect, power) };
  }

  function applyStatus({ targetId, effect }) {
    const target = livingFighter(fighters, targetId);
    if (!target) return;
    const adapted = adaptedEffect(target, effect);
    if (!adapted) return;
    target.combatant = addStatus(target.combatant, mitigatedEffect(target, adapted));
    const color = FEEDBACK_COLORS.statuses[adapted.id];
    if (color !== undefined) effects.status(target.actor, color);
  }

  return {
    ...createAreaOutcomes(context, { applyStatus }),
    ...createShotOutcomes(context),
    applyStatus,
    tally: ({ targetId, id }) => fighters.get(targetId).held.tally(id),
    clearTally: ({ targetId, id }) => fighters.get(targetId).held.clearTally(id),
    stagger({ targetId, effect }) {
      const target = livingFighter(fighters, targetId);
      if (!target || !adaptedEffect(target, effect)) return;
      const earliest = now() + effect.delayMs;
      target.warning = null;
      target.slots.forEach((slot) => {
        slot.readyAt = Math.max(slot.readyAt, earliest);
      });
      effects.status(target.actor, FEEDBACK_COLORS.stagger);
    },
    protect({ targetId, durationMs }) {
      const target = livingFighter(fighters, targetId);
      if (!target || target.isBoss) return;
      target.combatant = protectCombatant(target.combatant, now() + durationMs);
    },
    recharge({ targetId }) {
      const target = livingFighter(fighters, targetId);
      if (!target) return;
      target.slots.forEach((slot) => {
        slot.readyAt = now();
      });
    },
    heal({ targetId, amount }) {
      const target = livingFighter(fighters, targetId);
      if (!target) return;
      const boosted = Math.round(amount * healingMultiplier(fighterEffects(target)));
      target.combatant = healCombatant(target.combatant, boosted);
      effects.heal(target.actor);
    },
    wear({ targetId, amount }) {
      const target = livingFighter(fighters, targetId);
      if (target) target.combatant = wearCombatant(target.combatant, amount);
    },
    retaliate({ attackerId, targetId, amount }) {
      const target = livingFighter(fighters, targetId);
      if (target) combat.hurt(fighters.get(attackerId), target, amount);
    },
    capture({ attackerId, targetId }) {
      const target = livingFighter(fighters, targetId);
      if (!target) return;
      const { combatant, actor } = target;
      effects.status(actor, FEEDBACK_COLORS.held);
      const amount = unmitigatedDamage(combatant.health.current, combatant, rules);
      combat.hurt(fighters.get(attackerId), target, amount);
    },
    push({ targetId, origin, speed, durationMs }) {
      const target = livingFighter(fighters, targetId);
      if (target?.knockback) target.actor.knockBack(origin, { speed, durationMs }, now());
    },
    chain(outcome) {
      const attacker = fighters.get(outcome.attackerId);
      const struck = fighters.get(outcome.fromId).combatant;
      const amount = unmitigatedDamage(outcome.amount, struck, rules);
      for (const { from, to, foe } of chainHops(fighters, outcome)) {
        zap(from, to, outcome.attack);
        combat.hurt(attacker, foe, amount);
      }
    },
    spread(outcome) {
      for (const { from, to, foe } of chainHops(fighters, outcome)) {
        zap(from, to, outcome);
        applyStatus({ targetId: foe.id, effect: outcome.effect });
      }
    },
    cleanse({ targetId }) {
      const target = livingFighter(fighters, targetId);
      if (!target) return;
      target.combatant = cleanseCombatant(target.combatant);
      effects.status(target.actor, FEEDBACK_COLORS.held);
    },
    bloom: (outcome) => charms.bloom(outcome),
  };
}
