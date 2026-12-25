import { recentPulls } from '../../core/meta/pullHistory.js';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { createPanel } from '../ui/kit/panel.js';
import { CAPSULE_MACHINE, SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROW = { top: 24, height: 30, portrait: 24, textX: 34 };
const PORTRAIT_SCALE = 0.5;

function addRow(scene, { pokemon, index, text, portraits }) {
  const area = CAPSULE_LAYOUT.right;
  const left = area.x + SPACING.medium;
  const top = area.y + ROW.top + index * ROW.height;
  const slot = scene.add
    .rectangle(left, top, ROW.portrait, ROW.portrait, CAPSULE_MACHINE.shelfSlot)
    .setOrigin(0);
  const name = scene.add.text(left + ROW.textX, top, pokemon.name, TEXT_STYLES.body);
  const rarity = scene.add.text(
    left + ROW.textX,
    top + SPACING.large,
    text.rarities[pokemon.rarity],
    TEXT_STYLES.muted,
  );
  const parts = [slot, name, rarity];
  portraits.request(pokemon, (key) => {
    if (!slot.active) return;
    const center = { x: left + ROW.portrait / 2, y: top + ROW.portrait / 2 };
    parts.push(scene.add.image(center.x, center.y, key).setScale(PORTRAIT_SCALE));
  });
  return parts;
}

export function createShelf(scene, { text, portraits, pokedex, rules }) {
  const area = CAPSULE_LAYOUT.right;
  createPanel(scene, area);
  scene.add.text(
    area.x + SPACING.medium,
    area.y + SPACING.small,
    text.capsule.shelf,
    TEXT_STYLES.accent,
  );
  const empty = scene.add.text(
    area.x + SPACING.medium,
    area.y + ROW.top,
    text.capsule.shelfEmpty,
    TEXT_STYLES.muted,
  );
  let rows = [];

  function show(pokemonList) {
    rows.flat().forEach((part) => part.destroy());
    rows = pokemonList.map((pokemon, index) => addRow(scene, { pokemon, index, text, portraits }));
    empty.setVisible(pokemonList.length === 0);
  }

  return {
    showRecent(collection) {
      const pulls = recentPulls(collection, { pool: pokedex.allPokemon(), ...rules });
      show(pulls.map(({ pokemonId }) => pokedex.getPokemon(pokemonId)));
    },
  };
}
