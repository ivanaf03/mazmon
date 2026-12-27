import { COMBAT_EVENTS } from '../events.js';

function protectAttackerOn(eventName) {
  return {
    on: eventName,
    apply: ({ durationMs }, { attacker }) => [
      { kind: 'protect', targetId: attacker.id, durationMs },
    ],
  };
}

export const evade = protectAttackerOn(COMBAT_EVENTS.fire);
export const brace = protectAttackerOn(COMBAT_EVENTS.hit);
