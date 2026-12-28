import { createGuardianGlow } from '../effects/guardianGlow.js';
import { createBossBar } from '../ui/bossBar.js';
import { spawnElite } from './eliteSpawn.js';

const FIRST_PHASE = 'first';

export function createAlpha(scene, context, { row, ...spec }) {
  const fighter = spawnElite(scene, context, spec);
  const glow = createGuardianGlow(scene, fighter.actor, context.balance.dungeon.guardians.glow);
  const bar = createBossBar(scene, { name: spec.pokemon.name, markRatio: null, row });

  return {
    fighter,
    update() {
      glow.update();
      const { health } = fighter.combatant;
      bar.update({ health, phase: FIRST_PHASE, shielded: false, typeColor: null });
    },
    dismiss() {
      glow.destroy();
      bar.destroy();
    },
  };
}
