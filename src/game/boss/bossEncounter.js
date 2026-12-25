import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createTypeColors } from '../combat/combatRules.js';
import { fillTemplate } from '../ui/format.js';
import { createBossFight } from './bossFight.js';
import { playBossIntro } from './bossIntro.js';
import { spawnBoss } from './bossSpawn.js';
import { playBossVictory, victoryMessage } from './victory.js';

export function createBossEncounter(scene, context) {
  const { visit, balance, pokedex, text, fighters, combat, squad, roll } = context;
  const { pokemon, data } = visit.boss;
  const boss = spawnBoss(scene, {
    visit,
    balance,
    pokedex,
    fighters,
    looks: context.looks,
    room: context.room,
    layout: context.layout,
    player: squad.fighter,
    onContact: (attacker, target) => combat.touch(attacker, target, balance.boss.contactPower),
  });
  const fight = createBossFight(scene, {
    boss,
    pokemon,
    bossData: data,
    waitMultiplier: visit.boss.tuning.waitMultiplier,
    squad,
    fighters,
    combat,
    attacks: context.attacks,
    balance,
    pokedex,
    room: context.room,
    terrain: context.terrain,
    roll,
    now: context.now,
    colorOf: createTypeColors(pokedex.typeChart),
  });

  function start(onIntroDone) {
    context.audio.play(SOUND_EVENTS.bossWarning);
    playBossIntro(scene, {
      title: fillTemplate(text.boss.introTitle, { name: pokemon.name }),
      hint: text.boss.introHint,
      durationMs: balance.boss.introMs,
      onDone: () => {
        onIntroDone();
        fight.begin();
      },
    });
  }

  function defeat(onCleared) {
    fight.end();
    const { victory } = balance.boss;
    const message = victoryMessage({
      template: text.boss.victory,
      name: pokemon.name,
      ratio: victory.healRatio,
      text,
    });
    playBossVictory(scene, {
      squad,
      victory,
      message,
      effects: context.effects,
      onDone: onCleared,
    });
  }

  return { boss, start, defeat, update: fight.update, end: fight.end };
}
