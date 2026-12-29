import { COMBAT_EVENTS } from '../events.js';
import { fighterEffects } from './heldEffects.js';
import { handlersOf, periodicOutcomes } from './heldHandlers.js';

const ALWAYS = () => true;
const HELD_EVENTS = [COMBAT_EVENTS.fire, COMBAT_EVENTS.hit, COMBAT_EVENTS.hurt, COMBAT_EVENTS.kill];

function outcomesOf(handler, effect, { payload, now }) {
  const { holder, when = ALWAYS, ignoresRest = false } = handler;
  if (!when(payload)) return [];
  if (!ignoresRest && !payload[holder].held.wake(effect, now)) return [];
  return handler.apply(effect, payload);
}

function reactionsTo(eventName, payload) {
  return [payload.attacker, payload.target].filter(Boolean).flatMap((fighter) =>
    fighterEffects(fighter).flatMap((effect) =>
      handlersOf(effect)
        .filter(({ on, holder }) => on === eventName && payload[holder] === fighter)
        .map((handler) => ({ handler, effect })),
    ),
  );
}

export function connectHeld(events, { now, roll, applyOutcome }) {
  const listenerFor = (eventName) => (announcement) => {
    const payload = { ...announcement, roll };
    for (const { handler, effect } of reactionsTo(eventName, payload))
      outcomesOf(handler, effect, { payload, now: now() }).forEach(applyOutcome);
  };
  const disconnects = HELD_EVENTS.map((eventName) => events.on(eventName, listenerFor(eventName)));
  return () => disconnects.forEach((disconnect) => disconnect());
}

export function tickHeld(fighter, delta, applyOutcome) {
  for (const effect of fighterEffects(fighter)) {
    if (effect.everyMs === undefined || !fighter.held.ticks(effect, delta)) continue;
    periodicOutcomes(effect, fighter).forEach(applyOutcome);
  }
}
