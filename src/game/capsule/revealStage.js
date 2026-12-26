import { resetToIdle, settleForReveal } from './machinePose.js';
import { createRarityBadge, playRarityEffects, rarityLabel } from './rarityEffects.js';
import { createRevealCard } from './revealCard.js';
import { capsuleMelody } from '../audio/soundEvents.js';

export function createRevealStage(
  scene,
  { view, rig, text, audio, typeChart, portraits, silhouetteMs },
) {
  let shown = { badge: null, card: null };

  function showBadge(pull) {
    if (pull.rarityShown) return;
    pull.rarityShown = true;
    shown.badge = createRarityBadge(scene, {
      label: rarityLabel(text, pull.pokemon.rarity),
      color: pull.color,
    });
  }

  function playMelody(pull) {
    if (pull.melodyPlayed) return;
    pull.melodyPlayed = true;
    audio.play(capsuleMelody(pull.pokemon.rarity), { steadyPitch: true });
  }

  return {
    showRarity(context) {
      showBadge(context.pull);
      playRarityEffects(context);
    },
    open(pull, { skipped }) {
      if (skipped) settleForReveal({ view, rig, pull });
      showBadge(pull);
      playMelody(pull);
      shown.card = createRevealCard(scene, {
        pokemon: pull.pokemon,
        pull,
        text,
        typeChart,
        portraits,
        silhouetteMs,
      });
    },
    close() {
      Object.values(shown).forEach((part) => part?.destroy());
      shown = { badge: null, card: null };
      resetToIdle(scene, { view, rig });
    },
  };
}
