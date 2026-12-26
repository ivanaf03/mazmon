import { MOMENTS, NOTHING_SAID, pickLine, readingTime } from '../../core/combat/banter.js';
import { isDefeated } from '../../core/combat/combatant.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createSubtitles } from '../ui/subtitles.js';

const PLAYER_TEAM = 'player';

export function createBanter(scene, { speaker, events, rules, roll, now }) {
  const subtitles = createSubtitles(scene);
  const { fighter, name, lines } = speaker;
  let memory = NOTHING_SAID;

  function speak(moment) {
    const picked = pickLine(memory, { lines, moment, now: now() }, rules, roll);
    memory = picked.memory;
    if (picked.line === null) return false;
    subtitles.show({ name, line: picked.line, holdMs: readingTime(picked.line, rules.hold) });
    return true;
  }

  function isWeak() {
    const { health } = fighter.combatant;
    return health.current / health.max <= rules.weakRatio;
  }

  function complain() {
    if (isDefeated(fighter.combatant)) return;
    if (isWeak() && speak(MOMENTS.weak)) return;
    speak(MOMENTS.hurt);
  }

  events.on(COMBAT_EVENTS.hurt, ({ attacker, target }) => {
    if (target === fighter) {
      complain();
      return;
    }
    if (attacker === fighter && target.team === PLAYER_TEAM) speak(MOMENTS.hit);
  });
  events.on(COMBAT_EVENTS.kill, ({ target }) => {
    if (target === fighter) speak(MOMENTS.defeat);
  });

  return { introduce: () => speak(MOMENTS.intro) };
}
