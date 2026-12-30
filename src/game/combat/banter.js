import { MOMENTS, NOTHING_SAID, pickLine, readingTime } from '../../core/combat/banter.js';
import { isDefeated } from '../../core/combat/combatant.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createSpeechBubble } from '../ui/speechBubble.js';

const PLAYER_TEAM = 'player';

export function createBanter(scene, { speakers, lines, events, rules, roll, now }) {
  const bubbles = new Map(
    speakers.map((fighter) => [fighter, createSpeechBubble(scene, fighter.actor)]),
  );
  let memory = NOTHING_SAID;

  function speak(fighter, moment) {
    const picked = pickLine(memory, { lines, moment, now: now() }, rules, roll);
    memory = picked.memory;
    if (picked.line === null) return false;
    bubbles.forEach((bubble) => bubble.hide());
    bubbles.get(fighter).say(picked.line, readingTime(picked.line, rules.hold));
    return true;
  }

  function isWeak({ combatant: { health } }) {
    return health.current / health.max <= rules.weakRatio;
  }

  function complain(fighter) {
    if (isDefeated(fighter.combatant)) return;
    if (isWeak(fighter) && speak(fighter, MOMENTS.weak)) return;
    speak(fighter, MOMENTS.hurt);
  }

  events.on(COMBAT_EVENTS.hurt, ({ attacker, target }) => {
    if (bubbles.has(target)) complain(target);
    else if (bubbles.has(attacker) && target.team === PLAYER_TEAM) speak(attacker, MOMENTS.hit);
  });
  events.on(COMBAT_EVENTS.kill, ({ target }) => {
    if (bubbles.has(target) && !speak(target, MOMENTS.defeat)) bubbles.get(target).hide();
  });
}
