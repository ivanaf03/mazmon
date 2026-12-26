import { adaptStatusForBoss } from '../../core/combat/boss/bossStats.js';
import { createGuardianCombatant } from '../../core/combat/guardianStats.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createGuardianGlow } from '../effects/guardianGlow.js';
import { centerPosition } from '../rooms/placement.js';
import { createBossBar } from '../ui/bossBar.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { createBanter } from './banter.js';
import { createEnemyGroup, spawnEnemy } from './roomSpawns.js';
import { createSummons } from './summons.js';

const FIRST_ROW = 0;
const FIRST_PHASE = 'first';
const NORMAL_PACE = 1;

function spawnGuardian(scene, { guardian, level, balance, spawnContext, squad }) {
  const { statusResistance } = balance.boss;
  const traits = {
    isGuardian: true,
    knockback: null,
    adaptStatus: (effect) => adaptStatusForBoss(effect, statusResistance),
  };
  const position = centerPosition(spawnContext.room, balance.actor.feet);
  const { pokemon } = guardian;
  const fighter = spawnEnemy(
    scene,
    spawnContext,
    { position, pokemon, level, traits },
    squad.fighter,
  );
  fighter.combatant = createGuardianCombatant(
    { pokemon, level, immortal: spawnContext.immortal },
    balance.dungeon.guardians.multipliers,
    balance.formulas,
  );
  fighter.actor.setPushable(false);
  createEnemyGroup(scene, spawnContext, squad.fighter).add(fighter.actor);
  return fighter;
}

export function createGuardianEncounter(scene, context) {
  const { guardian, level, balance, text, audio, colorOf } = context;
  const { name, types } = guardian.pokemon;
  const { escorts, glow: glowStyle } = balance.dungeon.guardians;
  const fighter = spawnGuardian(scene, context);
  const glow = createGuardianGlow(scene, fighter.actor, glowStyle);
  const bar = createBossBar(scene, { name, markRatio: null, row: FIRST_ROW });
  const summons = createSummons(scene, {
    ...context,
    rules: escorts,
    summoners: [
      {
        fighter,
        level,
        pool: guardian.escorts,
        intervalMultiplier: NORMAL_PACE,
        color: colorOf(types[0]),
      },
    ],
  });
  const banter = createBanter(scene, {
    speakers: [{ fighter, name, lines: text.run.guardianLines }],
    events: context.combat.events,
    rules: balance.banter,
    roll: context.banterRoll,
    now: context.now,
  });
  banter.introduce();
  audio.play(SOUND_EVENTS.bossWarning);
  showNotice(scene, fillTemplate(text.run.guardianAwaits, { name }));

  return {
    update(delta) {
      if (!fighter.alive) return;
      glow.update();
      const { health } = fighter.combatant;
      bar.update({ health, phase: FIRST_PHASE, shielded: false, typeColor: null });
      summons.update(delta);
    },
    onDefeat() {
      glow.destroy();
      bar.destroy();
      summons.dismiss();
      showNotice(scene, fillTemplate(text.run.guardianDefeated, { name }));
    },
  };
}
