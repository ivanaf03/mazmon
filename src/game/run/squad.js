import { addStatus, relevelCombatant } from '../../core/combat/combatant.js';
import { heldAttack } from '../../core/combat/held/heldAttack.js';
import {
  cooldownMultiplier,
  entryStatuses,
  hasEffect,
} from '../../core/combat/held/heldEffects.js';
import { createHeldMemory, createHeldState } from '../../core/combat/held/heldState.js';
import { maxHealthAt } from '../../core/combat/stats.js';
import { shareExperience, trainLeader } from '../../core/run/experience.js';
import { createHeldLookup } from '../../core/run/heldItems.js';
import {
  createMember,
  firstDefeated,
  heal,
  healLiving,
  isDefeated,
  isMemberDefeated,
  leaderOf,
  replace,
  revive,
  sendNextIn,
  swapMembers,
  switchTo,
} from '../../core/run/team.js';
import { MOVEMENT_MODES, movementModeOf } from '../../core/movement/movementMode.js';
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

function memberOf(fighter, { experience, heldItem, heldBerry }) {
  const { pokemonId, level, health, statuses } = fighter.combatant;
  const cooldowns = fighter.slots.map((slot) => slot.readyAt);
  return { pokemonId, level, experience, health, statuses, cooldowns, heldItem, heldBerry };
}

function bodyOf({ actor, aim, overhead }) {
  return { actor, aim, overhead };
}

export function createSquad(initialTeam, context) {
  const { pokedex, balance, fighters, hazard, settle, immortal = false } = context;
  const lookup = createHeldLookup(pokedex, balance.formulas);
  const { effectsOf, healingOf, boostedPokemonOf, maxHealthOf } = lookup;
  const heldMemories = new Map();
  let team = initialTeam;
  let fighter = null;
  let version = 0;
  let isDueling = false;

  function sync() {
    team = replace(team, team.leader, memberOf(fighter, leaderOf(team)));
  }

  function healthOf(member, held) {
    const endures = immortal || isDueling || held.has('endure') || held.canEject();
    return {
      ...member.health,
      minimum: endures ? STANDING_MINIMUM_HEALTH : NO_MINIMUM_HEALTH,
    };
  }

  function memoryOf(index) {
    if (!heldMemories.has(index)) heldMemories.set(index, createHeldMemory());
    return heldMemories.get(index);
  }

  function livingAllies() {
    return team.members.filter(
      (member, index) => index !== team.leader && !isMemberDefeated(member),
    ).length;
  }

  function heldOf(pokemon, member) {
    const allies = livingAllies();
    return createHeldState({
      effects: effectsOf(member),
      canEvolve: pokemon.evolutions.length > 0,
      allies,
      canRetreat: allies > 0 && !isDueling,
      memory: memoryOf(team.leader),
    });
  }

  function slotsOf(pokemon, member) {
    const effects = effectsOf(member);
    const pace = cooldownMultiplier(effects);
    return slotsFor(pokemon, context).map((slot, index) => ({
      ...slot,
      attack: heldAttack(slot.attack, effects),
      cooldownMs: Math.round(slot.cooldownMs * pace),
      readyAt: member.cooldowns[index] ?? READY_NOW,
    }));
  }

  function movementOf(pokemon, { effects }) {
    if (hasEffect(effects, 'float')) return MOVEMENT_MODES.phase;
    return movementModeOf(pokemon.types, hazard);
  }

  function mountLeader() {
    const member = leaderOf(team);
    const pokemon = boostedPokemonOf(member);
    const held = heldOf(pokemon, member);
    const traits = playerTraits(balance);
    const fresh = combatantFor(pokemon, { ...traits, level: member.level }, balance.formulas);
    const body = bodyOf(fighter);
    fighters.remove(fighter);
    body.actor.become(textureKeyFor(pokemon.id));
    body.actor.setMovementMode(movementOf(pokemon, held));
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

  function sendLeaderOut() {
    mountLeader();
    for (const status of entryStatuses(fighter.held.effects))
      fighter.combatant = addStatus(fighter.combatant, status);
  }

  function commit(nextTeam) {
    if (nextTeam === team) return false;
    team = nextTeam;
    sendLeaderOut();
    return true;
  }

  function relevelLeader() {
    const member = leaderOf(team);
    const { level } = member;
    if (fighter.combatant.level === level) return;
    const pokemon = boostedPokemonOf(member);
    fighter.combatant = relevelCombatant(fighter.combatant, { pokemon, level }, balance.formulas);
  }

  function growthRules(cap) {
    return {
      cap,
      rules: balance.experience,
      maxHealthOf,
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
      sendLeaderOut();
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
    swap(first, second) {
      sync();
      const swapped = swapMembers(team, first, second);
      if (swapped === team) return false;
      const memories = [memoryOf(first), memoryOf(second)];
      heldMemories.set(second, memories[0]).set(first, memories[1]);
      team = swapped;
      version += 1;
      return true;
    },
    heal(ratio) {
      this.apply((current) => healLiving(current, ratio, healingOf));
    },
    healLeader(ratio) {
      this.apply((current) => {
        const member = leaderOf(current);
        const amount = Math.round(member.health.max * ratio * healingOf(member));
        return heal(current, current.leader, amount);
      });
    },
    reviveOne(ratio) {
      const index = firstDefeated(team);
      if (index < 0) return null;
      this.apply((current) => revive(current, index, ratio));
      return pokedex.getPokemon(team.members[index].pokemonId);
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
