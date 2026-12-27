import { createAllyEncounter } from '../run/allyEncounter.js';
import { DURATIONS } from '../ui/theme.js';

export function createHost(scene, context, { color, promptText = '' }) {
  const { room, visit, balance, effects } = context;
  const host = createAllyEncounter(scene, {
    room,
    pokemon: visit.host,
    entrance: { color, durationMs: DURATIONS.slow },
    feet: balance.actor.feet,
    interactDistance: balance.specialRooms.interactDistance,
    promptText,
    effects,
  });
  host.appear(false);
  return host;
}
