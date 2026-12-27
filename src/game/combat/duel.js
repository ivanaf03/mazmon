import { spareCombatant } from '../../core/combat/combatant.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { calmLeader } from '../../core/run/duel.js';
import { createBossBar } from '../ui/bossBar.js';
import { spawnElite } from './eliteSpawn.js';

const FIRST_ROW = 0;
const FIRST_PHASE = 'first';
const LAST_HEALTH = 1;

export function createDuel(scene, context) {
  const { pokemon, squad, balance, combat, attacks, fighters, now, vanish, onEnd } = context;
  const { mercyMs, multipliers } = balance.specialRooms.dojo;
  squad.setDueling(true);
  const rival = spawnElite(scene, context, {
    pokemon,
    level: squad.fighter.combatant.level,
    multipliers,
    traits: { isRival: true },
  });
  const bar = createBossBar(scene, { name: pokemon.name, markRatio: null, row: FIRST_ROW });
  let isOver = false;
  let hasLost = false;

  const stopListening = combat.events.on(COMBAT_EVENTS.hurt, ({ target }) => {
    if (target !== squad.fighter || target.combatant.health.current > LAST_HEALTH) return;
    const isSpared = target.combatant.health.minimum === LAST_HEALTH;
    if (isSpared) hasLost = true;
    else target.combatant = spareCombatant(target.combatant);
  });

  function close(hasWon) {
    isOver = true;
    stopListening();
    bar.destroy();
    squad.setDueling(false);
    onEnd(hasWon);
  }

  function surrender() {
    fighters.remove(rival);
    attacks.clearFrom(rival);
    vanish(rival);
    squad.apply((team) => calmLeader(team, now() + mercyMs));
    close(false);
  }

  return {
    update() {
      if (isOver) return;
      const { health } = rival.combatant;
      bar.update({ health, phase: FIRST_PHASE, shielded: false, typeColor: null });
      if (hasLost) surrender();
    },
    onRivalDefeat() {
      if (!isOver) close(true);
    },
  };
}
