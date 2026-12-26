import {
  hitCombatant,
  hurtCombatant,
  isDefeated,
  tickCombatant,
} from '../../core/combat/combatant.js';
import { calculateDamage, contactDamage, mitigatedDamage } from '../../core/combat/damage.js';
import { connectEffects } from '../../core/combat/effects/connectEffects.js';
import { EFFECT_HANDLERS } from '../../core/combat/effects/handlers.js';
import {
  incomingDamageModifiers,
  outgoingDamageModifiers,
} from '../../core/combat/effects/statuses.js';
import { scaleEffect } from '../../core/combat/effects/scaleEffect.js';
import { cappedHit, isInvulnerable } from '../../core/combat/health.js';
import { COMBAT_EVENTS, createCombatEvents } from '../../core/combat/events.js';
import { createOutcomeHandlers } from './outcomes.js';

const PLAYER_TEAM = 'player';

function damageFor(attacker, target, attack, context) {
  const hit = {
    power: attack.power,
    attacker: attacker.combatant,
    attackType: attack.type,
    defender: target.combatant,
    critChance: attack.critChance,
    modifiers: [
      ...outgoingDamageModifiers(attacker.combatant.statuses),
      ...incomingDamageModifiers(target.combatant.statuses),
    ],
  };
  return calculateDamage(hit, context.rules, context.roll);
}

function fairAmount(target, amount, rules) {
  if (target.team !== PLAYER_TEAM) return amount;
  return cappedHit(amount, target.combatant.health, rules.maxHitRatio);
}

function absorbed(target, { amount }) {
  return target.shell ? target.shell.absorb(amount) : amount;
}

export function createCombatSystem(context) {
  const { fighters, feedback, onDefeat, now } = context;
  const events = createCombatEvents();

  function afterDamage(attacker, target, damage) {
    events.emit(COMBAT_EVENTS.hurt, { attacker, target, ...damage });
    if (!isDefeated(target.combatant)) return;
    fighters.remove(target);
    events.emit(COMBAT_EVENTS.kill, { attacker, target });
    onDefeat(target);
  }

  function canBeHurt(target) {
    return target.alive && !target.shielded;
  }

  function strike(attacker, target, attack, origin) {
    if (!canBeHurt(target)) return;
    const raw = damageFor(attacker, target, attack, context);
    const damage = { ...raw, amount: fairAmount(target, raw.amount, context.rules) };
    const { impact } = attack;
    if (isInvulnerable(target.combatant.health, now())) return;
    const amount = absorbed(target, damage);
    const result = hitCombatant(target.combatant, { amount, impact }, now());
    target.combatant = result.combatant;
    feedback.showStrike(target, { damage, origin, impact, color: context.colorOf(attack.type) });
    events.emit(COMBAT_EVENTS.hit, {
      attacker,
      target,
      attack,
      damage,
      origin,
      growth: attacker.combatant.growth,
      roll: context.roll,
    });
    afterDamage(attacker, target, damage);
  }

  function touch(attacker, target, power) {
    if (!attacker.alive || !canBeHurt(target)) return;
    const pair = { attacker: attacker.combatant, defender: target.combatant };
    const raw = contactDamage(power, pair, context.rules);
    const amount = fairAmount(target, raw, context.rules);
    const result = hitCombatant(target.combatant, { amount }, now());
    if (!result.landed) return;
    target.combatant = result.combatant;
    feedback.showContact(target, attacker.actor);
    afterDamage(attacker, target, { amount });
  }

  function hurt(attacker, target, rawAmount) {
    if (!canBeHurt(target)) return;
    const mitigated = mitigatedDamage(rawAmount, target.combatant, context.rules);
    const amount = fairAmount(target, mitigated, context.rules);
    const landed = absorbed(target, { amount });
    target.combatant = hurtCombatant(target.combatant, landed);
    feedback.showTick(target);
    afterDamage(attacker, target, { amount });
  }

  function wound(target, amount) {
    feedback.showTick(target);
    afterDamage(null, target, { amount });
  }

  function scorch(target, { healthShare, effects }) {
    if (!canBeHurt(target) || isInvulnerable(target.combatant.health, now())) return;
    const amount = Math.ceil(target.combatant.health.max * healthShare);
    target.combatant = hurtCombatant(target.combatant, amount);
    wound(target, amount);
    effects.forEach((effect) => outcomes.applyStatus({ targetId: target.id, effect }));
  }

  function update(delta) {
    for (const fighter of fighters.living()) {
      if (fighter.shielded) continue;
      const ticked = tickCombatant(fighter.combatant, delta);
      fighter.combatant = ticked.combatant;
      if (ticked.damage === 0) continue;
      wound(fighter, ticked.damage);
    }
  }

  function afflict(attacker, target, effects) {
    if (!canBeHurt(target)) return;
    const { growth } = attacker.combatant;
    effects
      .map((effect) => scaleEffect(effect, growth))
      .forEach((effect) => outcomes.applyStatus({ targetId: target.id, effect }));
  }

  const system = { events, strike, touch, hurt, scorch, afflict, update };
  const outcomes = createOutcomeHandlers({ ...context, combat: system, now });
  const disconnect = connectEffects(events, EFFECT_HANDLERS, (outcome) =>
    outcomes[outcome.kind](outcome),
  );
  system.destroy = () => {
    disconnect();
    events.clear();
  };
  return system;
}
