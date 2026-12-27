import { COMBAT_EVENTS } from '../events.js';
import { fighterEffects } from './heldEffects.js';
import { HELD_HANDLERS, HOLDERS, periodicOutcomes } from './heldHandlers.js';

const ALWAYS = () => true;

function listenerFor(eventName, { now, applyOutcome }) {
  return (payload) => {
    for (const holder of Object.values(HOLDERS)) {
      const held = payload[holder]?.held;
      for (const effect of held?.effects ?? []) {
        const handler = HELD_HANDLERS[effect.id];
        if (handler?.on !== eventName || handler.holder !== holder) continue;
        const { when = ALWAYS } = handler;
        if (!when(payload)) continue;
        if (held.wake(effect, now())) handler.apply(effect, payload).forEach(applyOutcome);
      }
    }
  };
}

export function connectHeld(events, context) {
  const disconnects = [COMBAT_EVENTS.hit, COMBAT_EVENTS.hurt].map((eventName) =>
    events.on(eventName, listenerFor(eventName, context)),
  );
  return () => disconnects.forEach((disconnect) => disconnect());
}

export function tickHeld(fighter, delta, applyOutcome) {
  for (const effect of fighterEffects(fighter)) {
    if (effect.everyMs === undefined || !fighter.held.ticks(effect, delta)) continue;
    periodicOutcomes(effect, fighter).forEach(applyOutcome);
  }
}
