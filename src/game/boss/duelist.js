import { healCombatant } from '../../core/combat/combatant.js';
import { createTypeColors } from '../combat/combatRules.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { FILLS } from '../ui/theme.js';
import { createBossFight } from './bossFight.js';
import { spawnBoss } from './bossSpawn.js';
import { createBossSummons } from './bossSummons.js';

const NO_HELPERS = Object.freeze([]);

function spawnDuelist(scene, context) {
  const { opponent, seat, balance, combat, spawnContext } = context;
  return spawnBoss(scene, {
    ...spawnContext,
    opponent,
    seat,
    terrain: context.terrain,
    roll: context.roll,
    player: context.squad.fighter,
    onContact: (attacker, target) => combat.touch(attacker, target, balance.boss.contactPower),
  });
}

export function createDuelist(scene, context) {
  const { opponent, seat, balance, pokedex, text, effects } = context;
  const { pokemon, data, tuning } = opponent;
  const { powerScale, pair } = balance.boss;
  const isPaired = seat.count > 1;
  const colorOf = createTypeColors(pokedex.typeChart);
  const accent = colorOf(pokemon.types[0]);
  const boss = spawnDuelist(scene, context);
  const announce = (template) => showNotice(scene, fillTemplate(template, { name: pokemon.name }));
  const fight = createBossFight(scene, {
    ...context,
    boss,
    pokemon,
    bossData: data,
    waitMultiplier: tuning.waitMultiplier,
    damageMultiplier: isPaired ? powerScale * pair.powerScale : powerScale,
    colorOf,
    onSecondPhase: () => announce(text.boss.rage),
  });
  const summons = createBossSummons(scene, {
    ...context,
    boss,
    pool: isPaired ? NO_HELPERS : opponent.helpers,
    level: opponent.helperLevel,
    intervalMultiplier: tuning.waitMultiplier,
    color: accent,
  });

  return {
    boss,
    pokemon,
    accent,
    begin: fight.begin,
    isFighting: () => boss.alive && !fight.isOver(),
    darken: () => boss.actor.setBaseTint(FILLS.silhouette),
    reveal() {
      boss.actor.setBaseTint(null);
      effects.reward(boss.actor, accent);
    },
    update(delta) {
      fight.update(delta);
      if (!fight.isOver() && !boss.shielded) summons.update(delta);
    },
    fightAlone() {
      const amount = Math.round(boss.combatant.health.max * pair.survivor.healRatio);
      boss.combatant = healCombatant(boss.combatant, amount);
      effects.heal(boss.actor);
      fight.enrage(pair.survivor.speedMultiplier);
      announce(text.boss.survivor);
    },
    end() {
      fight.end();
      summons.dismiss();
    },
  };
}
