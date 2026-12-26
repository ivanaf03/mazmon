import Phaser from 'phaser';
import { topUses } from '../../core/stats/playerStats.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { formatCount, formatWhole } from '../ui/format.js';
import { createPanel } from '../ui/kit/panel.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { CARD, addCard } from './card.js';

const WIDE_CARD = { width: 152, gap: 5 };
const FAVORITE = {
  x: 7,
  y: 98,
  width: 466,
  height: 80,
  portraitSize: 40,
  portraitY: 30,
  textX: 62,
};
const NOTE_Y = 186;

function mostEvolved(stats, pokedex) {
  const known = new Map(pokedex.allPokemon().map((pokemon) => [String(pokemon.id), pokemon]));
  const [favorite] = topUses(stats.creatureEvolutions, Number.POSITIVE_INFINITY).filter(({ key }) =>
    known.has(key),
  );
  return favorite ? { pokemon: known.get(favorite.key), count: favorite.count } : null;
}

function cardsOf(stats, text) {
  const labels = text.stats.progress;
  const whole = (value) => formatWhole(value, text);
  return [
    { label: labels.highestLevel, value: whole(stats.highestLevel) },
    { label: labels.evolutions, value: whole(stats.evolutions) },
    { label: labels.stones, value: whole(stats.stones) },
  ];
}

function addPortrait(scene, pokemon, typeChart) {
  const portraits = createPortraitLoader(scene, typeChart);
  portraits.request(pokemon, (textureKey) =>
    scene.add
      .image(FAVORITE.x + SPACING.large, FAVORITE.y + FAVORITE.portraitY, textureKey)
      .setOrigin(0)
      .setDisplaySize(FAVORITE.portraitSize, FAVORITE.portraitSize),
  );
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, portraits.stop);
}

function addFavorite(scene, favorite, { text, pokedex }) {
  const labels = text.stats.progress;
  createPanel(scene, FAVORITE);
  const line = (x, y, content, style) =>
    scene.add.text(FAVORITE.x + x, FAVORITE.y + y, content, style);
  line(SPACING.large, SPACING.medium, labels.favorite, TEXT_STYLES.accent);
  if (!favorite) {
    line(SPACING.large, FAVORITE.portraitY, labels.noFavorite, TEXT_STYLES.muted);
    return;
  }
  const { pokemon, count } = favorite;
  addPortrait(scene, pokemon, pokedex.typeChart);
  line(FAVORITE.textX, FAVORITE.portraitY + SPACING.small, pokemon.name, TEXT_STYLES.body);
  line(
    FAVORITE.textX,
    FAVORITE.portraitY + SPACING.medium + SPACING.large,
    formatCount(count, labels.favoriteCount, text),
    TEXT_STYLES.muted,
  );
}

export function showProgressTab(scene, { stats, text, pokedex }) {
  cardsOf(stats, text).forEach((card, index) =>
    addCard(scene, card, {
      x: CARD.left + index * (WIDE_CARD.width + WIDE_CARD.gap),
      y: CARD.top,
      width: WIDE_CARD.width,
    }),
  );
  addFavorite(scene, mostEvolved(stats, pokedex), { text, pokedex });
  scene.add.text(CARD.left, NOTE_Y, text.stats.progress.note, TEXT_STYLES.muted);
}
