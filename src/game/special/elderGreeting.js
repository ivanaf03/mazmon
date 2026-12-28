import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { createCinematics } from '../boss/cinematic/cinematics.js';
import { ELDER_MOMENTS } from '../boss/cinematic/stagings.js';

export function createElderGreeting(scene, { visit, text }) {
  if (visit.planned.roomClass !== ROOM_CLASSES.elder) return null;
  const { prompt, lines } = text.run.elder;
  const cinematics = createCinematics(scene);
  const moments = Object.values(ELDER_MOMENTS);

  return {
    prompt,
    play(pokemon, onDone) {
      moments.forEach((moment) =>
        cinematics.play({
          pokemon,
          moment,
          line: lines[moment],
          onDone: moment === moments.at(-1) ? onDone : null,
        }),
      );
    },
  };
}
