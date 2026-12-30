import { MOMENTS } from '../../core/combat/banter.js';
import { createDirector } from '../../core/combat/boss/director.js';
import { pickOne } from '../../core/random/pick.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createBanter } from '../combat/banter.js';
import { createSummons } from '../combat/summons.js';
import { flashCamera, shakeCamera } from '../effects/cameraEffects.js';
import { fillTemplate } from '../ui/format.js';
import { DURATIONS } from '../ui/theme.js';
import { createCinematics } from './cinematic/cinematics.js';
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
  const cinematics = createCinematics(scene);
  const duelists = opponents.map((opponent, index) =>
    createDuelist(scene, {
      ...context,
      opponent,
      director,
      seat: { index, count: opponents.length },
      onRage: (onDone) => speak(opponent, MOMENTS.rage, onDone),
    }),
  );
  const summons = createSummons(scene, {
    ...context,
    rules: rules.summons,
    summoners: duelists.map(({ summoner }) => summoner),
  });
  createBanter(scene, {
    speakers: duelists.map(({ boss }) => boss),
    lines: text.banter.boss,
    events: context.combat.events,
    rules: balance.banter,
    roll: context.speechRoll,
    now: context.now,
  });
  const [{ accent }] = duelists;
  const wording = {
    ...(duelists.length > 1 ? text.boss.pair : text.boss.single),
    name: duelists.map(({ pokemon }) => pokemon.name).join(text.boss.pairSeparator),
  };
  const fighting = () => duelists.filter((duelist) => duelist.isFighting());

  function speak({ pokemon, data }, moment, onDone) {
    cinematics.play({
      pokemon,
      moment,
      line: pickOne(data.lines[moment], context.speechRoll),
      onDone,
    });
  }

  function introduce(onDone) {
    const [first, ...others] = opponents;
    speak(first, MOMENTS.intro, onDone);
    others.forEach((opponent) => speak(opponent, MOMENTS.intro));
  }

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
      onDone: () =>
        introduce(() => {
          onIntro(false);
          duelists.forEach((duelist) => duelist.begin());
        }),
    });
  }

  function celebrate(fallen, onCleared) {
    playBossVictory(scene, {
      boss: fallen.boss,
      squad,
      rules,
      banner: victoryBanner({ text, wording, ratio: rules.victory.healRatio, accent }),
      effects: context.effects,
      color: fallen.accent,
      lastWords: (onDone) => speak(fallen, MOMENTS.defeat, onDone),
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
      if (fighting().length > 0) {
        speak(fallen, MOMENTS.defeat, () =>
          fighting().forEach((survivor) => survivor.fightAlone()),
        );
        return;
      }
      summons.dismiss();
      celebrate(fallen, onCleared);
    },
    triumph(onDone) {
      const [winner] = fighting();
      end();
      playBossTriumph(scene, {
        triumph: rules.triumph,
        visuals: rules.visuals,
        banner: {
          title: fillTemplate(wording.triumph, { name: wording.name }),
          subtitle: text.boss.triumphSubtitle,
          accent,
        },
        lastWords: (onSpoken) => speak(winner, MOMENTS.triumph, onSpoken),
        onDone,
      });
    },
  };
}
