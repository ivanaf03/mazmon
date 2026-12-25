import { healLiving } from '../../core/run/team.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { playBossIntro } from '../boss/bossIntro.js';
import { createTypeColors } from '../combat/combatRules.js';
import { connectEnemies, enemySpec, spawnWave } from '../combat/roomSpawns.js';
import { spawnFighter } from '../combat/spawn.js';
import { entryTileOf, namedSpawnPosition } from '../rooms/placement.js';
import { createBossBar } from '../ui/bossBar.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';

const FULL_PERCENT = 100;
const AREA_SHAPE = 'area';
const PASS_OBSTACLES = 'pass';
const TARGET_ORIGIN = 'target';

function quakeSlot(pokemon, { area }, name) {
  return {
    attack: {
      id: 'guardianQuake',
      name,
      type: pokemon.types[0],
      shape: AREA_SHAPE,
      power: area.power,
      cooldownMs: area.cooldownMs,
      range: area.range,
      obstacles: PASS_OBSTACLES,
      effects: [],
      settings: { origin: TARGET_ORIGIN, radius: area.radius },
    },
    cooldownMs: area.cooldownMs,
    readyAt: 0,
  };
}

function spawnGuardian(scene, context, player) {
  const { visit, balance, room, layout, text } = context;
  const rules = balance.guardian;
  const { pokemon } = visit.guardian;
  const position = namedSpawnPosition(room, {
    name: layout.spawnNames.boss,
    feet: balance.actor.feet,
  });
  const entry = { pokemon, healthMultiplier: rules.healthMultiplier };
  const guardian = spawnFighter(
    scene,
    {
      ...enemySpec(context, { position, entry }, player),
      extraSlots: [quakeSlot(pokemon, rules, text.guardian.quake)],
      warningMs: rules.warningMs,
    },
    context,
  );
  connectEnemies(scene, context, { enemies: [guardian], player });
  spawnWave(scene, context, {
    wave: visit.guardian.helpers.map((helper) => ({ pokemon: helper, healthMultiplier: 1 })),
    player,
    playerTile: entryTileOf({ ...context, sides: visit.sides }),
  });
  return guardian;
}

export function createGuardianEncounter(scene, context) {
  const { visit, balance, text, squad, audio } = context;
  const { pokemon } = visit.guardian;
  const guardian = spawnGuardian(scene, context, squad.fighter);
  const bar = createBossBar(scene, { name: pokemon.name, markRatio: null });
  let barShown = true;

  function hideBar() {
    if (!barShown) return;
    barShown = false;
    bar.destroy();
  }

  function start(onIntroDone) {
    audio.play(SOUND_EVENTS.bossWarning);
    playBossIntro(scene, {
      banner: {
        title: fillTemplate(text.guardian.introTitle, { name: pokemon.name }),
        subtitle: text.guardian.introSubtitle,
        accent: createTypeColors(context.pokedex.typeChart)(pokemon.types[0]),
      },
      hint: text.boss.introHint,
      durationMs: balance.guardian.introMs,
      onDone: onIntroDone,
    });
  }

  function update() {
    if (barShown)
      bar.update({ health: guardian.combatant.health, phase: 'first', shielded: false });
  }

  function defeat() {
    hideBar();
    const ratio = balance.guardian.healRatio;
    if (squad.fighter.alive) {
      squad.apply((team) => healLiving(team, ratio));
      context.effects.heal(squad.fighter.actor);
    }
    const percent = formatPercent(ratio * FULL_PERCENT, text);
    showNotice(scene, fillTemplate(text.guardian.victory, { name: pokemon.name, percent }));
  }

  return { guardian, start, update, defeat, end: hideBar };
}
