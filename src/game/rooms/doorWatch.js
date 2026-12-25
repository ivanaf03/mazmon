import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createDoors, openDoorPositions } from './doors.js';

export function watchDoors(room, { layout, sides, hasFoes, events, effects, audio, onCleared }) {
  const doors = createDoors(room, { layout, sides });
  doors.lock(hasFoes);
  events.on(COMBAT_EVENTS.roomCleared, () => {
    doors.lock(false);
    if (hasFoes) {
      audio.play(SOUND_EVENTS.door);
      effects.door(openDoorPositions(room, { layout, sides }), room.tones.dustColor);
    }
    onCleared();
  });
}
