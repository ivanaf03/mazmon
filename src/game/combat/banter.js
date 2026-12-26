import { MOMENTS, NOTHING_SAID, pickLine, readingTime } from '../../core/combat/banter.js';
import { isDefeated } from '../../core/combat/combatant.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createSubtitles } from '../ui/subtitles.js';

const PLAYER_TEAM = 'player';

export function createBanter(scene, { speakers, events, rules, roll, now }) {
  const subtitles = createSubtitles(scene);
  const speakerFor = (fighter) => speakers.find((speaker) => speaker.fighter === fighter);
  let memory = NOTHING_SAID;

  function speak({ name, lines }, moment) {
    const picked = pickLine(memory, { lines, moment, now: now() }, rules, roll);
    memory = picked.memory;
    if (picked.line === null) return false;
    subtitles.show({ name, line: picked.line, holdMs: readingTime(picked.line, rules.hold) });
    return true;
  }

  function isWeak({ combatant: { health } }) {
    return health.current / health.max <= rules.weakRatio;
  }

  function complain(speaker) {
    if (isDefeated(speaker.fighter.combatant)) return;
    if (isWeak(speaker.fighter) && speak(speaker, MOMENTS.weak)) return;
    speak(speaker, MOMENTS.hurt);
  }

  events.on(COMBAT_EVENTS.hurt, ({ attacker, target }) => {
    const victim = speakerFor(target);
    if (victim) {
      complain(victim);
      return;
    }
    const aggressor = speakerFor(attacker);
    if (aggressor && target.team === PLAYER_TEAM) speak(aggressor, MOMENTS.hit);
  });
  events.on(COMBAT_EVENTS.kill, ({ target }) => {
    const fallen = speakerFor(target);
    if (fallen) speak(fallen, MOMENTS.defeat);
  });

  return {
    introduce() {
      speakers.forEach((speaker, index) =>
        scene.time.delayedCall(index * rules.introGapMs, () => {
          if (speaker.fighter.alive) speak(speaker, MOMENTS.intro);
        }),
      );
    },
    say: (fighter, moment) => speak(speakerFor(fighter), moment),
  };
}
