import Phaser from 'phaser';
import { createFallbackDisc } from './fallbackDisc.js';
import { pokemonNumber } from './pokemonSprites.js';

const PORTRAIT_PREFIX = 'portrait-';
const PORTRAIT_SIZE = 40;

function portraitKeyFor(pokemonId) {
  return `${PORTRAIT_PREFIX}${pokemonNumber(pokemonId)}`;
}

function portraitUrlFor(pokemonId) {
  return `assets/pokemon/${pokemonNumber(pokemonId)}/portrait.png`;
}

export function createPortraitLoader(scene, typeChart) {
  const waiting = new Map();

  function finish(textureKey) {
    const { callbacks } = waiting.get(textureKey);
    waiting.delete(textureKey);
    callbacks.forEach((callback) => callback(textureKey));
  }

  function onFileComplete(key) {
    if (waiting.has(key)) finish(key);
  }

  function onLoaderComplete() {
    for (const [textureKey, { pokemon }] of [...waiting]) {
      const { color } = typeChart[pokemon.types[0]];
      createFallbackDisc(scene, textureKey, { size: PORTRAIT_SIZE, color });
      finish(textureKey);
    }
  }

  scene.load.on(Phaser.Loader.Events.FILE_COMPLETE, onFileComplete);
  scene.load.on(Phaser.Loader.Events.COMPLETE, onLoaderComplete);

  function request(pokemon, onReady) {
    const textureKey = portraitKeyFor(pokemon.id);
    if (scene.textures.exists(textureKey)) {
      onReady(textureKey);
      return;
    }
    if (waiting.has(textureKey)) {
      waiting.get(textureKey).callbacks.push(onReady);
      return;
    }
    waiting.set(textureKey, { pokemon, callbacks: [onReady] });
    scene.load.image(textureKey, portraitUrlFor(pokemon.id));
    scene.load.start();
  }

  function stop() {
    scene.load.off(Phaser.Loader.Events.FILE_COMPLETE, onFileComplete);
    scene.load.off(Phaser.Loader.Events.COMPLETE, onLoaderComplete);
    waiting.clear();
  }

  return { request, stop };
}
