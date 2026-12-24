import { COMBAT_EVENTS } from '../events.js';

function handlersFor(eventName, handlers, applyOutcome) {
  return (payload) => {
    for (const effect of payload.attack?.effects ?? []) {
      const handler = handlers[effect.id];
      if (handler.on !== eventName) continue;
      handler.apply(effect, payload).forEach(applyOutcome);
    }
  };
}

export function connectEffects(events, handlers, applyOutcome) {
  const disconnects = Object.values(COMBAT_EVENTS).map((eventName) =>
    events.on(eventName, handlersFor(eventName, handlers, applyOutcome)),
  );
  return () => disconnects.forEach((disconnect) => disconnect());
}
