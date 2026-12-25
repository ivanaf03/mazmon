import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { SOUND_EVENTS, shapeSound } from './soundEvents.js';

const PLAYER_TEAM = 'player';
const STRONG_MATCHUP = 'effective';

function hitSound(damage) {
  return damage.critical || damage.matchup === STRONG_MATCHUP
    ? SOUND_EVENTS.strongHit
    : SOUND_EVENTS.hit;
}

export function connectSoundCues(events, audio) {
  events.on(COMBAT_EVENTS.fire, ({ attack }) => audio.play(shapeSound(attack.shape)));
  events.on(COMBAT_EVENTS.hit, ({ target, damage }) => {
    if (target.team !== PLAYER_TEAM) audio.play(hitSound(damage));
  });
  events.on(COMBAT_EVENTS.hurt, ({ target }) => {
    if (target.team === PLAYER_TEAM) audio.play(SOUND_EVENTS.hurt);
  });
}
