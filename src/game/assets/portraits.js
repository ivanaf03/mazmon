import Phaser from 'phaser';
import { pokemonNumber } from './pokemonSprites.js';

const PORTRAIT_PREFIX = 'portrait-';
const PORTRAIT_SIZE = 40;

function portraitKeyFor(pokemonId) {
  return `${PORTRAIT_PREFIX}${pokemonNumber(pokemonId)}`;
}

function portraitUrlFor(pokemonId) {
  return `assets/pokemon/${pokemonNumber(pokemonId)}/portrait.png`;
}

function createFallback(scene, textureKey, color) {
  const texture = scene.textures.createCanvas(textureKey, PORTRAIT_SIZE, PORTRAIT_SIZE);
  const context = texture.getContext();
  context.fillStyle = color;
  context.fillRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
  texture.refresh();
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

  function onFileError(file) {
    if (!waiting.has(file.key)) return;
    const { pokemon } = waiting.get(file.key);
    createFallback(scene, file.key, typeChart[pokemon.types[0]].color);
    finish(file.key);
  }

  scene.load.on(Phaser.Loader.Events.FILE_COMPLETE, onFileComplete);
  scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileError);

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
    scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileError);
    waiting.clear();
  }

  return { request, stop };
}
