import { MOMENTS } from '../../core/combat/banter.js';
import { createDirector } from '../../core/combat/boss/director.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createBanter } from '../combat/banter.js';
import { createSummons } from '../combat/summons.js';
import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { fillTemplate } from '../ui/format.js';
import { DURATIONS } from '../ui/theme.js';
import { createDuelist } from './duelist.js';
import { playBossIntro } from './bossIntro.js';
import { playBossTriumph, playBossVictory, victoryBanner } from './victory.js';

function typeNames(pokemon, { text, typeChart }) {
  return pokemon.types.map((type) => typeChart[type].name).join(text.boss.typeSeparator);
}

function introBanner(duelists, wording, { text, typeChart }) {
  const types = duelists
    .map(({ pokemon }) => typeNames(pokemon, { text, typeChart }))
    .join(text.boss.pairSeparator);
  return {
    title: fillTemplate(text.boss.introTitle, { name: wording.name }),
    subtitle: fillTemplate(wording.introSubtitle, { types }),
    accent: duelists[0].accent,
  };
}

export function createBossEncounter(scene, { opponents, onIntro, ...context }) {
  const { balance, pokedex, text, squad } = context;
  const rules = balance.boss;
  const director = createDirector(rules.pair);
  const duelists = opponents.map((opponent, index) =>
    createDuelist(scene, {
      ...context,
      opponent,
      director,
      seat: { index, count: opponents.length },
      onRage: (boss) => banter.say(boss, MOMENTS.rage),
    }),
  );
  const banter = createBanter(scene, {
    speakers: duelists.map(({ boss, pokemon }, index) => ({
      fighter: boss,
      name: pokemon.name,
      lines: opponents[index].data.lines,
    })),
    events: context.combat.events,
    rules: balance.banter,
    roll: context.banterRoll,
    now: context.now,
  });
  const summons = createSummons(scene, {
    ...context,
    rules: rules.summons,
    summoners: duelists.map(({ summoner }) => summoner),
  });
  const [{ accent }] = duelists;
  const wording = {
    ...(duelists.length > 1 ? text.boss.pair : text.boss.single),
    name: duelists.map(({ pokemon }) => pokemon.name).join(text.boss.pairSeparator),
  };
  const fighting = () => duelists.filter((duelist) => duelist.isFighting());

  function reveal() {
    shakeCamera(scene, rules.visuals.shakeMs, rules.visuals.shakeIntensity);
    flashCamera(scene, DURATIONS.medium);
    duelists.forEach((duelist) => duelist.reveal());
  }

  function start() {
    onIntro(true);
    context.audio.play(SOUND_EVENTS.bossWarning);
    duelists.forEach((duelist) => duelist.darken());
    playBossIntro(scene, {
      banner: introBanner(duelists, wording, { text, typeChart: pokedex.typeChart }),
      hint: text.boss.introHint,
      durationMs: rules.introMs,
      onReveal: reveal,
      onDone: () => {
        onIntro(false);
        duelists.forEach((duelist) => duelist.begin());
        banter.introduce();
      },
    });
  }

  function celebrate(fallen, onCleared) {
    playBossVictory(scene, {
      boss: fallen.boss,
      squad,
      victory: rules.victory,
      visuals: rules.visuals,
      banner: victoryBanner({ text, wording, ratio: rules.victory.healRatio, accent }),
      effects: context.effects,
      color: fallen.accent,
      onDone: onCleared,
    });
  }

  function end() {
    duelists.forEach((duelist) => duelist.end());
    summons.dismiss();
  }

  return {
    start,
    end,
    isFighting: () => fighting().length > 0,
    update(delta) {
      director.advance(delta);
      duelists.forEach((duelist) => duelist.update(delta));
      summons.update(delta);
    },
    onBossDefeat(boss, onCleared) {
      const fallen = duelists.find((duelist) => duelist.boss === boss);
      fallen.end();
      const survivors = fighting();
      if (survivors.length > 0) {
        survivors.forEach((survivor) => survivor.fightAlone());
        return;
      }
      summons.dismiss();
      celebrate(fallen, onCleared);
    },
    triumph(onDone) {
      const [winner] = fighting();
      end();
      banter.say(winner.boss, MOMENTS.triumph);
      playBossTriumph(scene, {
        triumph: rules.triumph,
        visuals: rules.visuals,
        banner: {
          title: fillTemplate(wording.triumph, { name: wording.name }),
          subtitle: text.boss.triumphSubtitle,
          accent,
        },
        onDone,
      });
    },
  };
}
