import { adaptStatusForBoss } from '../../core/combat/boss/bossStats.js';
import { createGuardianCombatant } from '../../core/combat/guardianStats.js';
import { centerPosition } from '../rooms/placement.js';
import { createEnemyGroup, spawnEnemy } from './roomSpawns.js';

export function spawnElite(scene, context, { pokemon, level, multipliers, traits, position }) {
  const { balance, spawnContext, squad } = context;
  const fighter = spawnEnemy(
    scene,
    spawnContext,
    {
      position: position ?? centerPosition(spawnContext.room, balance.actor.feet),
      pokemon,
      level,
      traits: {
        ...traits,
        knockback: null,
        adaptStatus: (effect) => adaptStatusForBoss(effect, balance.boss.statusResistance),
      },
    },
    squad.fighter,
  );
  fighter.combatant = createGuardianCombatant(
    { pokemon, level, immortal: spawnContext.immortal },
    multipliers,
    balance.formulas,
  );
  fighter.actor.setPushable(false);
  createEnemyGroup(scene, spawnContext, squad.fighter).add(fighter.actor);
  return fighter;
}
