import { playerMaxHealth } from '../../core/combat/derivedStats.js';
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
export const PLAYER_COOLDOWN_MULTIPLIER = 1;
const READY_NOW = 0;
const IMMORTAL_MINIMUM_HEALTH = 1;

export function newMember(pokemon, formulas) {
  return createMember(pokemon.id, playerMaxHealth(pokemon.stats.health, formulas));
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

function memberOf(fighter) {
  const { pokemonId, health, statuses } = fighter.combatant;
  return { pokemonId, health, statuses, cooldowns: fighter.slots.map((slot) => slot.readyAt) };
}

function bodyOf(fighter) {
  const { actor, aim, icons, healthBar } = fighter;
  return { actor, aim, icons, healthBar };
}

export function createSquad(initialTeam, context) {
  const { pokedex, balance, fighters, hazard, settle, immortal = false } = context;
  let team = initialTeam;
  let fighter = null;
  let version = 0;

  function sync() {
    team = replace(team, team.leader, memberOf(fighter));
  }

  function healthOf(member) {
    return immortal ? { ...member.health, minimum: IMMORTAL_MINIMUM_HEALTH } : member.health;
  }

  function slotsOf(pokemon, member) {
    return slotsFor(pokemon, PLAYER_COOLDOWN_MULTIPLIER, context).map((slot, index) => ({
      ...slot,
      readyAt: member.cooldowns[index] ?? READY_NOW,
    }));
  }

  function mountLeader() {
    const member = leaderOf(team);
    const pokemon = pokedex.getPokemon(member.pokemonId);
    const traits = playerTraits(balance);
    const fresh = combatantFor(pokemon, traits, balance.formulas);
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

  return {
    get fighter() {
      return fighter;
    },
    get version() {
      return version;
    },
    memberCount: () => team.members.length,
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
