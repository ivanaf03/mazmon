import { createHealth } from '../../core/combat/health.js';
import { spawnFighter } from '../combat/spawn.js';
import { bossBehavior } from './bossBehavior.js';

const DECOY_HEALTH = 1;

export function createDecoys(scene, context) {
  const { boss, pokemon, squad, spawnContext, effects, colorOf } = context;
  const { roam } = spawnContext.balance.boss;
  const color = colorOf(pokemon.types[0]);
  let decoys = [];
  let remainingMs = 0;

  function decoySpec(position) {
    return {
      pokemon,
      team: boss.team,
      position,
      behaviorFor: () => bossBehavior(squad.fighter.actor, roam),
      level: boss.combatant.level,
      knockback: null,
      aimsLive: false,
      warns: false,
      shakesCamera: false,
      isDecoy: true,
    };
  }

  function spawnDecoy(position) {
    const decoy = spawnFighter(scene, decoySpec(position), {
      ...spawnContext,
      hazard: spawnContext.room.hazard,
    });
    const { overhead } = decoy;
    decoy.combatant = { ...decoy.combatant, health: createHealth(DECOY_HEALTH) };
    decoy.overhead = {
      ...overhead,
      update: (actor, own, leaderLevel) => overhead.update(actor, boss.combatant, leaderLevel),
    };
    decoy.actor.setBaseTint(boss.actor.baseTint);
    decoy.actor.setImmovable(true);
    return decoy;
  }

  function vanish(decoy) {
    spawnContext.fighters.remove(decoy);
    effects.puff(decoy.actor, { color });
    decoy.actor.defeat();
    decoy.overhead.hide();
  }

  function clear() {
    decoys.filter((decoy) => decoy.alive).forEach(vanish);
    decoys = [];
  }

  return {
    show({ positions, lifeMs }) {
      clear();
      decoys = positions.map(spawnDecoy);
      remainingMs = lifeMs;
    },
    update(delta) {
      if (decoys.length === 0) return;
      remainingMs -= delta;
      if (remainingMs <= 0) clear();
    },
    isStanding: (index) => Boolean(decoys[index]?.alive),
    clear,
  };
}
