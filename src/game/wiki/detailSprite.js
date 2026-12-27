import Phaser from 'phaser';
import { animationKey } from '../actors/animations.js';
import {
  loadPokemonSprites,
  releasePokemonSprite,
  spriteDataFor,
  textureKeyFor,
} from '../assets/pokemonSprites.js';
import { FILLS } from '../ui/theme.js';

const IDLE_ROW = 0;
const MAX_SCALE = 2;
const EMPTY_TEXTURE = '__DEFAULT';

function scaleToFit(frame, maxSize) {
  const largestSide = Math.max(frame.frameWidth, frame.frameHeight);
  return Phaser.Math.Clamp(Math.floor(maxSize / largestSide), 1, MAX_SCALE);
}

function paintSilhouette(sprite, silhouette) {
  if (silhouette) {
    sprite.setTint(FILLS.silhouette).setTintMode(Phaser.TintModes.FILL);
    return;
  }
  sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
}

export function createDetailSprite(scene, config) {
  const { x, y, maxSize, loadOptions } = config;
  const sprite = scene.add.sprite(x, y, EMPTY_TEXTURE).setVisible(false);
  const loading = new Set();
  let wantedId = null;
  let shownKey = null;

  function display(textureKey, silhouette) {
    if (shownKey === textureKey) return;
    const idle = spriteDataFor(scene, textureKey).animations.idle;
    sprite.setTexture(textureKey).setScale(scaleToFit(idle, maxSize));
    sprite.play(animationKey(textureKey, 'idle', IDLE_ROW));
    paintSilhouette(sprite, silhouette);
    sprite.setVisible(true);
    shownKey = textureKey;
  }

  function hide() {
    sprite.stop();
    sprite.setTexture(EMPTY_TEXTURE).setVisible(false);
    if (shownKey) releasePokemonSprite(scene, shownKey);
    shownKey = null;
    wantedId = null;
  }

  function onLoaded(pokemon, silhouette) {
    loading.delete(pokemon.id);
    const textureKey = textureKeyFor(pokemon.id);
    if (wantedId === pokemon.id) display(textureKey, silhouette);
    else if (shownKey !== textureKey) releasePokemonSprite(scene, textureKey);
  }

  function show(pokemon, silhouette) {
    if (wantedId === pokemon.id) return;
    hide();
    wantedId = pokemon.id;
    const textureKey = textureKeyFor(pokemon.id);
    if (scene.textures.exists(textureKey)) {
      display(textureKey, silhouette);
      return;
    }
    const isLoading = loading.has(pokemon.id);
    if (!isLoading) loadPokemonSprites(scene, [pokemon], loadOptions);
    scene.load.once(Phaser.Loader.Events.COMPLETE, () => onLoaded(pokemon, silhouette));
    if (isLoading) return;
    loading.add(pokemon.id);
    scene.load.start();
  }

  function release() {
    if (shownKey) releasePokemonSprite(scene, shownKey);
    shownKey = null;
    wantedId = null;
  }

  return { show, hide, release };
}
