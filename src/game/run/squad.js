import { relevelCombatant } from '../../core/combat/combatant.js';
import { cooldownMultiplier } from '../../core/combat/held/heldEffects.js';
import { createHeldMemory, createHeldState } from '../../core/combat/held/heldState.js';
import { maxHealthAt } from '../../core/combat/stats.js';
import { shareExperience, trainLeader } from '../../core/run/experience.js';
import { createHeldLookup } from '../../core/run/heldItems.js';
import {
  createMember,
  healLiving,
  isDefeated,
  leaderOf,
  replace,
  sendNextIn,
  switchTo,
} from '../../core/run/team.js';
import { movementModeOf } from '../../core/movement/movementMode.js';
import { textureKeyFor } from '../assets/pokemonSprites.js';
import { combatantFor, slotsFor } from '../combat/spawn.js';

const PLAYER_TEAM = 'player';
const READY_NOW = 0;
const STANDING_MINIMUM_HEALTH = 1;
const NO_MINIMUM_HEALTH = 0;

export function newMember(pokemon, level, formulas) {
  return createMember(pokemon.id, {
    level,
    maxHealth: maxHealthAt(pokemon.stats.health, level, formulas),
  });
}

export function playerTraits(balance) {
  return {
    team: PLAYER_TEAM,
    invulnerabilityMs: balance.player.invulnerabilityMs,
    knockback: balance.player.knockback,
    aimsLive: true,
    warns: false,
    shakesCamera: true,
  };
}

function memberOf(fighter, { experience, heldItem }) {
  const { pokemonId, level, health, statuses } = fighter.combatant;
  const cooldowns = fighter.slots.map((slot) => slot.readyAt);
  return { pokemonId, level, experience, health, statuses, cooldowns, heldItem };
}

function bodyOf({ actor, aim, overhead }) {
  return { actor, aim, overhead };
}

export function createSquad(initialTeam, context) {
  const { pokedex, balance, fighters, hazard, settle, immortal = false } = context;
  const { effectsOf, healingOf } = createHeldLookup(pokedex.getItem);
  const heldMemories = new Map();
  let team = initialTeam;
  let fighter = null;
  let version = 0;
  let isDueling = false;

  function sync() {
    team = replace(team, team.leader, memberOf(fighter, leaderOf(team)));
  }

  function healthOf(member, held) {
    const endures = immortal || isDueling || held.has('endure');
    return {
      ...member.health,
      minimum: endures ? STANDING_MINIMUM_HEALTH : NO_MINIMUM_HEALTH,
    };
  }

  function memoryOf(index) {
    if (!heldMemories.has(index)) heldMemories.set(index, createHeldMemory());
    return heldMemories.get(index);
  }

  function heldOf(pokemon, member) {
    return createHeldState({
      effects: effectsOf(member),
      canEvolve: pokemon.evolutions.length > 0,
      memory: memoryOf(team.leader),
    });
  }

  function slotsOf(pokemon, member) {
    const pace = cooldownMultiplier(effectsOf(member));
    return slotsFor(pokemon, context).map((slot, index) => ({
      ...slot,
      cooldownMs: Math.round(slot.cooldownMs * pace),
      readyAt: member.cooldowns[index] ?? READY_NOW,
    }));
  }

  function mountLeader() {
    const member = leaderOf(team);
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const held = heldOf(pokemon, member);
    const traits = playerTraits(balance);
    const fresh = combatantFor(pokemon, { ...traits, level: member.level }, balance.formulas);
    const body = bodyOf(fighter);
    fighters.remove(fighter);
    body.actor.become(textureKeyFor(pokemon.id));
    body.actor.setMovementMode(movementModeOf(pokemon.types, hazard));
    settle(body.actor);
    fighter = fighters.add({
      ...traits,
      ...body,
      combatant: { ...fresh, health: healthOf(member, held), statuses: member.statuses },
      slots: slotsOf(pokemon, member),
      held,
      immortal,
    });
    version += 1;
  }

  function commit(nextTeam) {
    if (nextTeam === team) return false;
    team = nextTeam;
    mountLeader();
    return true;
  }

  function relevelLeader() {
    const { pokemonId, level } = leaderOf(team);
    if (fighter.combatant.level === level) return;
    const pokemon = pokedex.getPokemon(pokemonId);
    fighter.combatant = relevelCombatant(fighter.combatant, { pokemon, level }, balance.formulas);
  }

  function growthRules(cap) {
    return {
      cap,
      rules: balance.experience,
      maxHealthOf: (pokemonId, level) =>
        maxHealthAt(pokedex.getPokemon(pokemonId).stats.health, level, balance.formulas),
    };
  }

  function grow(change) {
    sync();
    const grown = change(team);
    team = grown.team;
    relevelLeader();
    version += 1;
    return grown.levelUps;
  }

  return {
    get fighter() {
      return fighter;
    },
    get version() {
      return version;
    },
    memberCount: () => team.members.length,
    leaderIndex: () => team.leader,
    take(spawned) {
      fighter = spawned;
      mountLeader();
    },
    team() {
      sync();
      return team;
    },
    apply(change) {
      sync();
      team = change(team);
      mountLeader();
    },
    heal(ratio) {
      this.apply((current) => healLiving(current, ratio, healingOf));
    },
    gainExperience: (amount, { floorLevel, cap }) =>
      grow((current) =>
        shareExperience(current, amount, { ...growthRules(cap), floorLevel, effectsOf }),
      ),
    train: (levels, { cap }) => grow((current) => trainLeader(current, levels, growthRules(cap))),
    setDueling(value) {
      sync();
      isDueling = value;
      mountLeader();
    },
    switchTo(index, now) {
      if (isDueling) return false;
      sync();
      const { switchCooldownMs, switchInvulnerabilityMs } = balance.team;
      return commit(
        switchTo(team, index, {
          now,
          cooldownMs: switchCooldownMs,
          invulnerabilityMs: switchInvulnerabilityMs,
        }),
      );
    },
    sendNextIn(now) {
      sync();
      if (isDefeated(team)) return false;
      return commit(
        sendNextIn(team, { now, invulnerabilityMs: balance.team.replacementInvulnerabilityMs }),
      );
    },
  };
}
