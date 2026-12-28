import { shuffle } from '../../core/random/pick.js';
import { createCinematics } from '../boss/cinematic/cinematics.js';

export function createEliteIntro(scene, { moment, lines, roll }) {
  const cinematics = createCinematics(scene);
  const unsaid = shuffle(lines, roll);

  return {
    play(pokemonList, onDone) {
      const [first, ...others] = pokemonList.map((pokemon) => ({
        pokemon,
        moment,
        line: unsaid.shift(),
      }));
      cinematics.play({ ...first, onDone });
      others.forEach(cinematics.play);
    },
  };
}
