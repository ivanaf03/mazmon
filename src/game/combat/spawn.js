import { createCombatant } from '../../core/combat/combatant.js';
import { movesFor } from '../../core/combat/moveset.js';
import { Actor } from '../actors/Actor.js';
import { textureKeyFor } from '../assets/pokemonSprites.js';
import { createStatusIcons } from '../effects/statusIcons.js';

function slotsFor(pokemon, cooldownMultiplier, context) {
  const { pokedex, balance } = context;
  return movesFor(pokemon, pokedex.attackForType, balance.combat).map((move) => ({
    attack: move.attack,
    cooldownMs: Math.round(move.cooldownMs * cooldownMultiplier),
    readyAt: 0,
  }));
}

export function spawnFighter(scene, spec, context) {
  const { pokemon, position, behaviorFor, cooldownMultiplier, ...traits } = spec;
  const { balance, fighters } = context;
  const slots = slotsFor(pokemon, cooldownMultiplier, context);
  const actor = new Actor(scene, {
    ...position,
    textureKey: textureKeyFor(pokemon.id),
    behavior: behaviorFor(slots),
    feet: balance.actor.feet,
  });
  const combatant = createCombatant(
    {
      pokemon,
      role: traits.team,
      immortal: traits.immortal,
      invulnerabilityMs: traits.invulnerabilityMs,
    },
    balance.formulas,
  );
  return fighters.add({
    ...traits,
    actor,
    combatant,
    slots,
    aim: { x: position.x, y: position.y },
    icons: createStatusIcons(scene, balance.feedback.statusIcon),
  });
}
