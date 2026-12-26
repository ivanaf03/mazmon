import Phaser from 'phaser';
import { registerAnimations, removeAnimations } from '../actors/animations.js';
import { headOffsetOf } from './spriteTop.js';

const TEXTURE_PREFIX = 'pokemon-';
const NUMBER_DIGITS = 4;
const FALLBACK_FRAME_MS = 1000;

export function pokemonNumber(pokemonId) {
  return String(pokemonId).padStart(NUMBER_DIGITS, '0');
}

export function textureKeyFor(pokemonId) {
  return `${TEXTURE_PREFIX}${pokemonNumber(pokemonId)}`;
}

export function spriteDataFor(scene, textureKey) {
  return scene.textures.get(textureKey).customData.sprite;
}

export function headOffsetFor(scene, textureKey) {
  return scene.textures.get(textureKey).customData.headOffset;
}

function prepareTexture(scene, textureKey, sprite) {
  const texture = scene.textures.get(textureKey);
  Object.assign(texture.customData, { sprite, headOffset: headOffsetOf(texture, sprite) });
  registerAnimations(scene, textureKey, sprite);
}

function fallbackSprite(size) {
  const frame = { x: 0, y: 0, frameWidth: size, frameHeight: size, durations: [FALLBACK_FRAME_MS] };
  return { directions: 1, animations: { idle: frame } };
}

function createFallback(scene, pokemon, options) {
  const textureKey = textureKeyFor(pokemon.id);
  if (scene.textures.exists(textureKey)) scene.textures.remove(textureKey);
  const { fallbackSize, typeChart } = options;
  const texture = scene.textures.createCanvas(textureKey, fallbackSize, fallbackSize);
  const context = texture.getContext();
  context.fillStyle = typeChart[pokemon.types[0]].color;
  context.fillRect(0, 0, fallbackSize, fallbackSize);
  texture.refresh();
  prepareTexture(scene, textureKey, fallbackSprite(fallbackSize));
}

function queueImage(scene, pokemon) {
  const textureKey = textureKeyFor(pokemon.id);
  const completeEvent = `${Phaser.Loader.Events.FILE_KEY_COMPLETE}image-${textureKey}`;
  scene.load.once(completeEvent, () => prepareTexture(scene, textureKey, pokemon.sprite));
  scene.load.image(textureKey, pokemon.sprite.image);
}

export function loadPokemonSprites(scene, pokemonList, options) {
  const pending = pokemonList.filter(
    (pokemon) => !scene.textures.exists(textureKeyFor(pokemon.id)),
  );
  const queued = new Map();
  for (const pokemon of pending) {
    if (!pokemon.sprite) {
      createFallback(scene, pokemon, options);
      continue;
    }
    queued.set(textureKeyFor(pokemon.id), pokemon);
    queueImage(scene, pokemon);
  }
  if (queued.size === 0) return;
  const onError = (file) => {
    if (queued.has(file.key)) createFallback(scene, queued.get(file.key), options);
  };
  scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
  scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
    scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
  });
}

export function releasePokemonSprite(scene, textureKey) {
  if (!scene.textures.exists(textureKey)) return;
  removeAnimations(scene, textureKey, spriteDataFor(scene, textureKey));
  scene.textures.remove(textureKey);
}

export function releaseUnusedSprites(scene, keptPokemon) {
  const kept = new Set(keptPokemon.map((pokemon) => textureKeyFor(pokemon.id)));
  scene.textures
    .getTextureKeys()
    .filter((textureKey) => textureKey.startsWith(TEXTURE_PREFIX) && !kept.has(textureKey))
    .forEach((textureKey) => releasePokemonSprite(scene, textureKey));
}
