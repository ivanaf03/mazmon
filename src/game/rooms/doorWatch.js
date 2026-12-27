import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createDoors, openDoorPositions } from './doors.js';

export function watchDoors(room, { layout, sides, hasFoes, events, effects, audio, onCleared }) {
  const doors = createDoors(room, { layout, sides });
  let fighting = hasFoes;
  doors.lock(fighting);
  events.on(COMBAT_EVENTS.roomCleared, () => {
    doors.lock(false);
    if (fighting) {
      audio.play(SOUND_EVENTS.door);
      effects.door(openDoorPositions(room, { layout, sides: sides() }), room.tones.dustColor);
    }
    fighting = false;
    onCleared();
  });
  return {
    trap() {
      fighting = true;
      doors.lock(true);
      audio.play(SOUND_EVENTS.door);
    },
  };
}
