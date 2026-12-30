import { animationKey } from '../actors/animations.js';
import { loadPokemonSprites, textureKeyFor } from '../assets/pokemonSprites.js';

const FACING_PLAYER_ROW = 0;
const MASCOT_SCALE = 2;

export function queueMascot(scene, { pokedex, balance }) {
  loadPokemonSprites(scene, [pokedex.getPokemon(balance.menu.mascotId)], {
    typeChart: pokedex.typeChart,
    fallbackSize: balance.actor.fallbackSpriteSize,
  });
}

export function createMascot(scene, { x, y, mascotId }) {
  const textureKey = textureKeyFor(mascotId);
  return scene.add
    .sprite(x, y, textureKey)
    .setScale(MASCOT_SCALE)
    .play(animationKey(textureKey, 'idle', FACING_PLAYER_ROW));
}
