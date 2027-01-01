import { createCombatant } from '../../core/combat/combatant.js';
import { movesFor } from '../../core/combat/moveset.js';
import { movementModeOf } from '../../core/movement/movementMode.js';
import { Actor } from '../actors/Actor.js';
import { textureKeyFor } from '../assets/pokemonSprites.js';
import { createOverhead } from '../effects/overhead.js';

export function slotsFor(pokemon, { pokedex, balance }) {
  return movesFor(pokemon, pokedex.attackForType, balance.combat).map((move) => ({
    attack: move.attack,
    cooldownMs: Math.round(move.cooldownMs),
    readyAt: 0,
  }));
}

function techniqueSlot({ strikes: [opening, ...followUps], warningMs }, cooldownMs) {
  return { attack: opening.attack, cooldownMs, readyAt: 0, warningMs, followUps };
}

export function combatantFor(pokemon, { level, immortal, invulnerabilityMs }, formulas) {
  return createCombatant({ pokemon, level, immortal, invulnerabilityMs }, formulas);
}

export function spawnFighter(scene, spec, context) {
  const { pokemon, position, behaviorFor, technique, ...traits } = spec;
  const showsOwnBar = traits.isBoss || traits.isGuardian || traits.isRival || traits.isDecoy;
  const { balance, fighters, looks, levelText } = context;
  const slots = technique ? [techniqueSlot(technique, traits.restMs)] : slotsFor(pokemon, context);
  const actor = new Actor(scene, {
    ...position,
    textureKey: textureKeyFor(pokemon.id),
    behavior: behaviorFor(slots),
    feet: balance.actor.feet,
    motion: balance.motion,
    looks,
  });
  actor.setMovementMode(movementModeOf(pokemon.types, context.hazard));
  actor.look.markTeam(traits.team);
  return fighters.add({
    ...traits,
    actor,
    combatant: combatantFor(pokemon, traits, balance.formulas),
    slots,
    aim: { x: position.x, y: position.y },
    overhead: createOverhead(scene, {
      balance,
      team: traits.team,
      levelText,
      hasBar: traits.hasBar ?? !showsOwnBar,
    }),
  });
}
