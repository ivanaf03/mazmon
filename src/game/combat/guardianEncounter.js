import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createGuardianGlow } from '../effects/guardianGlow.js';
import { createBossBar } from '../ui/bossBar.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { createBanter } from './banter.js';
import { spawnElite } from './eliteSpawn.js';
import { createSummons } from './summons.js';

const FIRST_ROW = 0;
const FIRST_PHASE = 'first';
const NORMAL_PACE = 1;

export function createGuardianEncounter(scene, context) {
  const { guardian, level, balance, text, audio, colorOf } = context;
  const { name, types } = guardian.pokemon;
  const { escorts, multipliers, glow: glowStyle } = balance.dungeon.guardians;
  const fighter = spawnElite(scene, context, {
    pokemon: guardian.pokemon,
    level,
    multipliers,
    traits: { isGuardian: true },
  });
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
    speaker: { fighter, name, lines: text.run.guardianLines },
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
