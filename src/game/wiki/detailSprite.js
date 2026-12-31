import Phaser from 'phaser';
import { animationKey } from '../actors/animations.js';
import {
  loadPokemonSprites,
  releasePokemonSprite,
  spriteDataFor,
  textureKeyFor,
} from '../assets/pokemonSprites.js';
import { standIn } from '../assets/portraitStand.js';
import { FILLS } from '../ui/theme.js';

const IDLE_ROW = 0;
const EMPTY_TEXTURE = '__DEFAULT';

function paintSilhouette(sprite, silhouette) {
  if (silhouette) {
    sprite.setTint(FILLS.silhouette).setTintMode(Phaser.TintModes.FILL);
    return;
  }
  sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
}

export function createDetailSprite(scene, config) {
  const { x, stand, loadOptions } = config;
  const sprite = scene.add.sprite(x, stand.top, EMPTY_TEXTURE).setVisible(false);
  const loading = new Set();
  let wantedId = null;
  let shownKey = null;

  function display(textureKey, silhouette) {
    if (shownKey === textureKey) return;
    standIn(sprite.setTexture(textureKey), spriteDataFor(scene, textureKey), stand);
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
