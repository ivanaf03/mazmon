import { createCombatant, tuneCombatant } from '../../core/combat/combatant.js';
import { movesFor } from '../../core/combat/moveset.js';
import { movementModeOf } from '../../core/movement/movementMode.js';
import { Actor } from '../actors/Actor.js';
import { textureKeyFor } from '../assets/pokemonSprites.js';
import { createHealthBar } from '../effects/healthBar.js';
import { createStatusIcons } from '../effects/statusIcons.js';
import { FILLS } from '../ui/theme.js';

const UNSCALED = 1;

export function slotsFor(pokemon, cooldownMultiplier, context) {
  const { pokedex, balance } = context;
  return movesFor(pokemon, pokedex.attackForType, balance.combat).map((move) => ({
    attack: move.attack,
    cooldownMs: Math.round(move.cooldownMs * cooldownMultiplier),
    readyAt: 0,
  }));
}

export function combatantFor(pokemon, traits, formulas) {
  const { team, immortal, invulnerabilityMs } = traits;
  return createCombatant({ pokemon, role: team, immortal, invulnerabilityMs }, formulas);
}

function tunedCombatant(pokemon, traits, formulas) {
  const { damageCap = null, healthMultiplier = UNSCALED } = traits;
  return tuneCombatant(combatantFor(pokemon, traits, formulas), { damageCap, healthMultiplier });
}

export function spawnFighter(scene, spec, context) {
  const { pokemon, position, behaviorFor, cooldownMultiplier, extraSlots = [], ...traits } = spec;
  const { balance, fighters, looks } = context;
  const slots = [...slotsFor(pokemon, cooldownMultiplier, context), ...extraSlots];
  const isElite = (traits.healthMultiplier ?? UNSCALED) > UNSCALED;
  const actor = new Actor(scene, {
    ...position,
    textureKey: textureKeyFor(pokemon.id),
    behavior: behaviorFor(slots),
    feet: balance.actor.feet,
    motion: balance.motion,
    looks,
    outlineColor: isElite ? FILLS.eliteOutline : null,
  });
  actor.setMovementMode(movementModeOf(pokemon.types, context.hazard));
  return fighters.add({
    ...traits,
    actor,
    combatant: tunedCombatant(pokemon, traits, balance.formulas),
    slots,
    aim: { x: position.x, y: position.y },
    icons: createStatusIcons(scene, balance.feedback.statusIcon),
    healthBar: createHealthBar(scene, { config: balance.feedback.healthBar, team: traits.team }),
  });
}
