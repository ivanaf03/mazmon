import { createBossBar } from '../ui/bossBar.js';
import { createBossMotion } from './bossMotion.js';
import { createCocoon } from './cocoon.js';
import { createDecoys } from './decoys.js';
import { createPhaseVisuals } from './phaseVisuals.js';
import { createPlanRunner } from './planRunner.js';
import { createTelegraphs } from './telegraphs.js';
import { createBossZones } from './zones.js';

export function createBossRig(scene, context) {
  const { boss, pokemon, fighters, combat, attacks, balance, terrain, colorOf, effects } = context;
  const rules = balance.boss;
  const { hurtRadius } = balance.actor;
  const foes = () => fighters.foesOf(boss);
  const telegraphs = createTelegraphs(scene, {
    visuals: rules.visuals,
    lineWidth: balance.attackVisuals.lineWidth,
    hurtRadius,
    motifs: context.motifs,
  });
  const zones = createBossZones({
    telegraphs,
    combat,
    boss,
    foes,
    hurtRadius,
    damageMultiplier: context.damageMultiplier,
  });
  const cocoon = createCocoon(scene, { boss, combat, effects, rules: rules.cocoon });
  const bar = createBossBar(scene, {
    name: pokemon.name,
    markRatio: rules.phaseThreshold,
    row: context.seat.index,
  });
  const visuals = createPhaseVisuals(scene, {
    boss,
    visuals: rules.visuals,
    elite: { color: colorOf(pokemon.types[0]), rules: balance.motion.eliteAura },
  });
  const runner = createPlanRunner({
    telegraphs,
    attacks,
    combat,
    boss,
    foes,
    hurtRadius,
    zones,
    cocoon,
    motion: createBossMotion({ boss, terrain, now: context.now }),
    decoys: createDecoys(scene, context),
    colorOf,
    now: context.now,
    live: context.live,
    isFair: context.isFair,
  });

  function clear() {
    runner.cancel();
    zones.clear();
    telegraphs.clear();
    attacks.clearFrom(boss);
  }

  return {
    runner,
    bar,
    visuals,
    hazards: zones.areas,
    dangerAreas: () => [...runner.dangerAreas(), ...zones.areas()],
    updateMarks: telegraphs.update,
    clearMarks: telegraphs.clear,
    clear,
    destroy() {
      clear();
      cocoon.destroy();
      bar.destroy();
      visuals.destroy();
    },
  };
}
