import { createAllyEncounter } from '../run/allyEncounter.js';
import { playBlast } from '../effects/blast.js';
import { DURATIONS } from '../ui/theme.js';

const NOTHING = () => {};
const NO_PROMPT = () => '';

export function createHost(scene, context, { color, describe = NO_PROMPT }) {
  const { room, visit, balance, effects } = context;
  const host = createAllyEncounter(scene, {
    room,
    pokemon: visit.host,
    entrance: { color, durationMs: DURATIONS.slow },
    feet: balance.actor.feet,
    interactDistance: balance.specialRooms.interactDistance,
    describe,
    effects,
  });
  host.appear(false);

  function explode(onDone = NOTHING) {
    const { position } = host;
    host.leave();
    effects.defeat(position, color);
    playBlast(scene, { target: position, color, effects, rules: balance.boss, onDone });
  }

  return { ...host, explode };
}
