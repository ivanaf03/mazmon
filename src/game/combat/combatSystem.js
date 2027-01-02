import {
  hitCombatant,
  hurtCombatant,
  isDefeated,
  tickCombatant,
} from '../../core/combat/combatant.js';
import { calculateDamage, contactDamage, mitigatedDamage } from '../../core/combat/damage.js';
import { matchupOf, weaknessOf } from '../../core/combat/effectiveness.js';
import { connectEffects } from '../../core/combat/effects/connectEffects.js';
import { EFFECT_HANDLERS } from '../../core/combat/effects/handlers.js';
import {
  incomingDamageModifiers,
  outgoingDamageModifiers,
  vulnerabilityModifiers,
} from '../../core/combat/effects/statuses.js';
import { scaleEffect } from '../../core/combat/effects/scaleEffect.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { connectHeld, tickHeld } from '../../core/combat/held/connectHeld.js';
import { createDelayedOutcomes } from '../../core/combat/held/delayedOutcomes.js';
import {
  attackModifiers,
  criticalBonus,
  criticalMultiplier,
  fighterEffects,
  hasEffect,
  heldMatchup,
  resistanceModifiers,
} from '../../core/combat/held/heldEffects.js';
import { applyModifiers, executeModifiers } from '../../core/combat/modifiers.js';
import { cappedHit, isInvulnerable } from '../../core/combat/health.js';
import { COMBAT_EVENTS, createCombatEvents } from '../../core/combat/events.js';
import { createHeldGuards } from './heldGuards.js';
import { createOutcomeHandlers } from './outcomes.js';

const PLAYER_TEAM = 'player';

function damageFor(attacker, target, attack, context) {
  const { typeChart, critical } = context.rules;
  const held = fighterEffects(attacker);
  const matchup = heldMatchup(held, matchupOf(typeChart, attack.type, target.combatant.types));
  const strike = {
    attackType: attack.type,
    matchup,
    held: attacker.held,
    holder: attacker.combatant,
    target: target.combatant,
    distance: distanceBetween(attacker.actor, target.actor),
  };
  const hit = {
    power: attack.power,
    attacker: attacker.combatant,
    matchup,
    defender: target.combatant,
    critChance: (attack.critChance ?? critical.chance) + criticalBonus(held),
    critMultiplier: criticalMultiplier(held, critical.multiplier),
    modifiers: [
      ...outgoingDamageModifiers(attacker.combatant.statuses),
      ...incomingDamageModifiers(target.combatant.statuses),
      ...executeModifiers(attack, target.combatant.health),
      ...attackModifiers(held, strike),
      ...resistanceModifiers(target),
    ],
  };
  return calculateDamage(hit, context.rules, context.roll);
}

function attackAgainst(target, attack, { typeChart }) {
  if (!attack.matchesWeakness) return attack;
  return { ...attack, type: weaknessOf(typeChart, target.combatant.types, attack.type) };
}

function receivedAmount(target, amount, { minimumDamage }) {
  const modifiers = [
    ...vulnerabilityModifiers(target.combatant.statuses),
    ...resistanceModifiers(target),
  ];
  return Math.max(minimumDamage, Math.round(applyModifiers(amount, modifiers)));
}

function fairAmount(target, amount, rules) {
  if (target.team !== PLAYER_TEAM) return amount;
  return cappedHit(amount, target.combatant.health, rules.maxHitRatio);
}

function absorbed(target, { amount }) {
  return target.shell ? target.shell.absorb(amount) : amount;
}

export function createCombatSystem(context) {
  const { fighters, feedback, onDefeat, onRetreat, now } = context;
  const events = createCombatEvents();
  const guards = createHeldGuards(context);

  function creditFor(attacker, target) {
    return attacker ?? fighters.foesOf(target)[0] ?? null;
  }

  function afterDamage(attacker, target, damage, attack = null) {
    guards.endure(target);
    events.emit(COMBAT_EVENTS.hurt, { attacker, target, ...damage });
    if (guards.retreats(target)) {
      onRetreat(target);
      return;
    }
    if (!isDefeated(target.combatant)) return;
    fighters.remove(target);
    events.emit(COMBAT_EVENTS.kill, { attacker: creditFor(attacker, target), target, attack });
    onDefeat(target);
  }

  function canBeHurt(target) {
    return target.alive && !target.shielded;
  }

  function strike(attacker, target, usedAttack, origin) {
    if (!canBeHurt(target)) return;
    const attack = attackAgainst(target, usedAttack, context.rules);
    const raw = damageFor(attacker, target, attack, context);
    const damage = { ...raw, amount: fairAmount(target, raw.amount, context.rules) };
    const { impact } = attack;
    if (isInvulnerable(target.combatant.health, now())) return;
    if (guards.blocks(target, { attacker, attack })) return;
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
    afterDamage(attacker, target, damage, attack);
  }

  function touch(attacker, target, power) {
    if (!attacker.alive || !canBeHurt(target)) return;
    if (isInvulnerable(target.combatant.health, now()) || guards.blocks(target)) return;
    const pair = { attacker: attacker.combatant, defender: target.combatant };
    const raw = receivedAmount(target, contactDamage(power, pair, context.rules), context.rules);
    const amount = fairAmount(target, raw, context.rules);
    target.combatant = hitCombatant(target.combatant, { amount }, now()).combatant;
    feedback.showContact(target, attacker.actor);
    afterDamage(attacker, target, { amount });
  }

  function hurt(attacker, target, rawAmount) {
    if (!canBeHurt(target)) return;
    const mitigated = mitigatedDamage(rawAmount, target.combatant, context.rules);
    const received = receivedAmount(target, mitigated, context.rules);
    const amount = fairAmount(target, received, context.rules);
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
    if (hasEffect(fighterEffects(target), 'terrainGuard') || guards.blocks(target)) return;
    const { health, statuses } = target.combatant;
    const amount = Math.ceil(
      applyModifiers(health.max * healthShare, vulnerabilityModifiers(statuses)),
    );
    target.combatant = hurtCombatant(target.combatant, amount);
    wound(target, amount);
    effects.forEach((effect) => outcomes.applyStatus({ targetId: target.id, effect }));
  }

  function update(delta) {
    delayed.update(delta);
    context.charms.update();
    for (const fighter of fighters.living()) {
      if (fighter.shielded) continue;
      const ticked = tickCombatant(fighter.combatant, delta);
      fighter.combatant = ticked.combatant;
      if (ticked.ruptured) feedback.showRupture(fighter);
      if (ticked.damage > 0) wound(fighter, ticked.damage);
      if (fighter.alive && fighters.foesOf(fighter).length > 0)
        tickHeld(fighter, delta, applyOutcome);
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
  const schedule = (outcome) => applyOutcome(outcome);
  const outcomes = createOutcomeHandlers({ ...context, combat: system, now, schedule });
  const applyNow = (outcome) => outcomes[outcome.kind](outcome);
  const delayed = createDelayedOutcomes(applyNow);
  const applyOutcome = (outcome) =>
    outcome.delayMs === undefined ? applyNow(outcome) : delayed.add(outcome);
  system.apply = applyOutcome;
  const disconnects = [
    connectEffects(events, EFFECT_HANDLERS, applyOutcome),
    connectHeld(events, { now, roll: context.roll, applyOutcome }),
  ];
  system.destroy = () => {
    disconnects.forEach((disconnect) => disconnect());
    events.clear();
  };
  return system;
}
