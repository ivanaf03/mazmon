import { COMBAT_EVENTS } from '../events.js';

export const rampage = {
  on: COMBAT_EVENTS.kill,
  apply: (effect, { attacker }) => [{ kind: 'recharge', targetId: attacker.id }],
};
