import { relevelCombatant } from '../../core/combat/combatant.js';
import { maxHealthAt } from '../../core/combat/stats.js';
import { shareExperience } from '../../core/run/experience.js';
import {
  createMember,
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
const IMMORTAL_MINIMUM_HEALTH = 1;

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

function memberOf(fighter, { experience }) {
  const { pokemonId, level, health, statuses } = fighter.combatant;
  const cooldowns = fighter.slots.map((slot) => slot.readyAt);
  return { pokemonId, level, experience, health, statuses, cooldowns };
}

function bodyOf({ actor, aim, overhead }) {
  return { actor, aim, overhead };
}

export function createSquad(initialTeam, context) {
  const { pokedex, balance, fighters, hazard, settle, immortal = false } = context;
  let team = initialTeam;
  let fighter = null;
  let version = 0;

  function sync() {
    team = replace(team, team.leader, memberOf(fighter, leaderOf(team)));
  }

  function healthOf(member) {
    return immortal ? { ...member.health, minimum: IMMORTAL_MINIMUM_HEALTH } : member.health;
  }

  function slotsOf(pokemon, member) {
    return slotsFor(pokemon, context).map((slot, index) => ({
      ...slot,
      readyAt: member.cooldowns[index] ?? READY_NOW,
    }));
  }

  function mountLeader() {
    const member = leaderOf(team);
    const pokemon = pokedex.getPokemon(member.pokemonId);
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
      combatant: { ...fresh, health: healthOf(member), statuses: member.statuses },
      slots: slotsOf(pokemon, member),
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
    gainExperience(amount, { floorLevel, cap }) {
      sync();
      const shared = shareExperience(team, amount, {
        floorLevel,
        cap,
        rules: balance.experience,
        maxHealthOf: (pokemonId, level) =>
          maxHealthAt(pokedex.getPokemon(pokemonId).stats.health, level, balance.formulas),
      });
      team = shared.team;
      relevelLeader();
      version += 1;
      return shared.levelUps;
    },
    switchTo(index, now) {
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
