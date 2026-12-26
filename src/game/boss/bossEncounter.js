import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createTypeColors } from '../combat/combatRules.js';
import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { DURATIONS, FILLS } from '../ui/theme.js';
import { createBossFight } from './bossFight.js';
import { playBossIntro } from './bossIntro.js';
import { spawnBoss } from './bossSpawn.js';
import { createBossSummons } from './bossSummons.js';
import { playBossTriumph, playBossVictory, victoryBanner } from './victory.js';

function introBanner(pokemon, { text, typeChart, accent }) {
  const types = pokemon.types.map((type) => typeChart[type].name).join(text.boss.typeSeparator);
  return {
    title: fillTemplate(text.boss.introTitle, { name: pokemon.name }),
    subtitle: fillTemplate(text.boss.introSubtitle, { types }),
    accent,
  };
}

function triumphBanner(pokemon, { text, accent }) {
  return {
    title: fillTemplate(text.boss.triumph.title, { name: pokemon.name }),
    subtitle: text.boss.triumph.subtitle,
    accent,
  };
}

function spawnEncounterBoss(scene, context) {
  const { opponent, balance, combat } = context;
  return spawnBoss(scene, {
    opponent,
    balance,
    pokedex: context.pokedex,
    fighters: context.fighters,
    looks: context.looks,
    room: context.room,
    layout: context.layout,
    terrain: context.terrain,
    roll: context.roll,
    player: context.squad.fighter,
    onContact: (attacker, target) => combat.touch(attacker, target, balance.boss.contactPower),
  });
}

export function createBossEncounter(scene, context) {
  const { opponent, balance, pokedex, text, squad } = context;
  const { pokemon, data, tuning } = opponent;
  const rules = balance.boss;
  const colorOf = createTypeColors(pokedex.typeChart);
  const accent = colorOf(pokemon.types[0]);
  const boss = spawnEncounterBoss(scene, context);
  const fight = createBossFight(scene, {
    ...context,
    boss,
    pokemon,
    bossData: data,
    waitMultiplier: tuning.waitMultiplier,
    damageMultiplier: tuning.damageMultiplier,
    colorOf,
    onSecondPhase: () => showNotice(scene, fillTemplate(text.boss.rage, { name: pokemon.name })),
  });
  const summons = createBossSummons(scene, {
    ...context,
    boss,
    pool: opponent.summons,
    intervalMultiplier: tuning.waitMultiplier,
    color: accent,
  });

  function reveal() {
    boss.actor.setBaseTint(null);
    shakeCamera(scene, rules.visuals.shakeMs, rules.visuals.shakeIntensity);
    flashCamera(scene, DURATIONS.medium);
    context.effects.reward(boss.actor, accent);
  }

  function start(onIntroDone) {
    context.audio.play(SOUND_EVENTS.bossWarning);
    boss.actor.setBaseTint(FILLS.silhouette);
    playBossIntro(scene, {
      banner: introBanner(pokemon, { text, typeChart: pokedex.typeChart, accent }),
      hint: text.boss.introHint,
      durationMs: rules.introMs,
      onReveal: reveal,
      onDone: () => {
        onIntroDone();
        fight.begin();
      },
    });
  }

  function update(delta) {
    fight.update(delta);
    if (!fight.isOver() && !boss.shielded) summons.update(delta);
  }

  function defeat(onCleared) {
    fight.end();
    summons.dismiss();
    playBossVictory(scene, {
      boss,
      squad,
      victory: rules.victory,
      visuals: rules.visuals,
      banner: victoryBanner({ text, name: pokemon.name, ratio: rules.victory.healRatio, accent }),
      effects: context.effects,
      color: accent,
      onDone: onCleared,
    });
  }

  function triumph(onDone) {
    fight.end();
    playBossTriumph(scene, {
      triumph: rules.triumph,
      visuals: rules.visuals,
      banner: triumphBanner(pokemon, { text, accent }),
      onDone,
    });
  }

  return {
    boss,
    start,
    defeat,
    triumph,
    update,
    isFighting: () => boss.alive && !fight.isOver(),
    end: fight.end,
  };
}
