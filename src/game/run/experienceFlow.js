import { statsAt } from '../../core/combat/stats.js';
import { createHeldLookup } from '../../core/run/heldItems.js';
import { leaderOf } from '../../core/run/team.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate } from '../ui/format.js';
import { AMBIENT_LOOPS, DEPTHS, DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';

const LABEL_GAP = 20;
const LABEL_RISE = 14;
const RISE_EASE = 'Cubic.easeOut';

function gainedStats(pokemon, { from, to }, formulas) {
  const before = statsAt(pokemon, from, formulas);
  const after = statsAt(pokemon, to, formulas);
  return Object.fromEntries(Object.keys(after).map((name) => [name, after[name] - before[name]]));
}

function describeGains(gains, text) {
  return Object.entries(gains)
    .filter(([, value]) => value > 0)
    .map(([stat, value]) =>
      fillTemplate(text.run.levelGain, { name: text.recruit.shortStats[stat], value }),
    )
    .join(text.run.levelGainSeparator);
}

function floatLabel(scene, actor, content) {
  const label = scene.add
    .text(actor.x, actor.headY() - LABEL_GAP, content, { ...TEXT_STYLES.chip, align: 'center' })
    .setOrigin(0.5, 1)
    .setDepth(DEPTHS.numbers);
  scene.tweens.add({
    targets: label,
    y: label.y - LABEL_RISE,
    duration: DURATIONS.slow,
    ease: RISE_EASE,
  });
  scene.tweens.add({
    targets: label,
    alpha: 0,
    delay: AMBIENT_LOOPS.noticeHold,
    duration: DURATIONS.medium,
    onComplete: () => label.destroy(),
  });
}

export function createExperienceFlow(scene, context) {
  const { plan, squad, pokedex, balance, effects, audio, text } = context;
  const { perEnemyLevel, perGuardian, perBoss } = plan.experience;
  const { boostedPokemonOf } = createHeldLookup(pokedex, balance.formulas);
  const sharing = { floorLevel: plan.levels.first, cap: plan.levels.boss };

  function experienceFrom({ isBoss, isGuardian, combatant }) {
    if (isBoss) return perBoss;
    return isGuardian ? perGuardian : perEnemyLevel * combatant.level;
  }

  function celebrate(levelUp) {
    const { actor } = squad.fighter;
    const pokemon = boostedPokemonOf(leaderOf(squad.team()));
    const gains = describeGains(gainedStats(pokemon, levelUp, balance.formulas), text);
    effects.reward(actor, FILLS.warmLight.core);
    floatLabel(scene, actor, fillTemplate(text.run.levelUp, { level: levelUp.to, gains }));
  }

  function announce(levelUps) {
    if (levelUps.length === 0) return;
    audio.play(SOUND_EVENTS.levelUp);
    const leaderUp = levelUps.find(({ index }) => index === squad.leaderIndex());
    if (leaderUp) celebrate(leaderUp);
  }

  return {
    onDefeat(fighter) {
      if (fighter.isSummon || fighter.isRival) return;
      announce(squad.gainExperience(experienceFrom(fighter), sharing));
    },
    train: (levels) => announce(squad.train(levels, sharing)),
  };
}
