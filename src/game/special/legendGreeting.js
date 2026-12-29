import { ROOM_CLASSES } from '../../core/dungeon/layout.js';
import { formatSeed } from '../../core/random/seed.js';
import { createCinematics } from '../boss/cinematic/cinematics.js';
import { fillTemplate } from '../ui/format.js';
import { fillKeys } from '../ui/keyText.js';

export function createLegendGreeting(scene, { planned, pokedex, text, seed }) {
  if (planned.roomClass !== ROOM_CLASSES.legend) return null;
  const { prompt, scenes } = pokedex.getLegend(planned.ally);
  const cinematics = createCinematics(scene);
  const values = { seed: formatSeed(seed) };

  return {
    describe: () => fillKeys(prompt, text),
    play(pokemon, onDone) {
      scenes.forEach(({ staging, title, line }, index) =>
        cinematics.play({
          pokemon,
          moment: staging,
          title,
          line: fillTemplate(line, values),
          onDone: index === scenes.length - 1 ? onDone : null,
        }),
      );
    },
  };
}
