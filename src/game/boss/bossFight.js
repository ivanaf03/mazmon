import { arenaOf, findPoint, randomPointIn, shiftArena } from '../../core/combat/boss/arena.js';
import {
  bossAttackList,
  copyableTypes,
  cyclesType,
  isCopyPattern,
  prepareAttack,
} from '../../core/combat/boss/arsenal.js';
import { bossPhaseRules, slowestSpeedOf } from '../../core/combat/boss/bossStats.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import {
  BRAIN_COMMANDS,
  createBossBrain,
  defeatBrain,
  finishAttack,
  startFight,
  stepBrain,
} from '../../core/combat/bossBrain.js';
import { pickOne } from '../../core/random/pick.js';
import { feetOf } from '../rooms/navigator.js';
import { createBossBar } from '../ui/bossBar.js';
import { createPhaseVisuals } from './phaseVisuals.js';
import { createPlanRunner } from './planRunner.js';
import { createTelegraphs } from './telegraphs.js';

const MS_PER_SECOND = 1000;
const ROOM_ORIGIN = Object.freeze({ x: 0, y: 0 });

function positionOf(actor) {
  return { x: actor.x, y: actor.y };
}

function brainRulesFor(pokemon, { rules, phases }) {
  return {
    attacks: bossAttackList(pokemon.types, rules.attackWeights),
    maxRepeats: rules.maxRepeats,
    openingWaitMs: rules.openingWaitMs,
    phaseThreshold: rules.phaseThreshold,
    phaseChangeMs: rules.phaseChangeMs,
    waitMs: { first: phases.first.waitMs, second: phases.second.waitMs },
  };
}

function arenasOf(room, margin) {
  const offset = room.toWorld(ROOM_ORIGIN);
  return {
    arena: shiftArena(arenaOf(room.model, 0), offset),
    field: shiftArena(arenaOf(room.model, margin), offset),
  };
}

export function createBossFight(scene, context) {
  const {
    boss,
    pokemon,
    bossData,
    squad,
    fighters,
    combat,
    attacks,
    balance,
    pokedex,
    room,
    terrain,
    roll,
    colorOf,
  } = context;
  const rules = balance.boss;
  const hurtRadius = balance.actor.hurtRadius;
  const phases = bossPhaseRules(rules.phases, bossData.phases, context.waitMultiplier);
  const brainRules = brainRulesFor(pokemon, { rules, phases });
  const patterns = pokemon.types.map(pokedex.bossPatternForType);
  const cycleChoices = copyableTypes(pokedex.allBossPatterns());
  const { arena, field } = arenasOf(room, rules.arenaMargin);
  const reachSpeed = slowestSpeedOf(balance.formulas, rules.slowestSpeedRating);
  const telegraphs = createTelegraphs(scene, {
    visuals: rules.visuals,
    lineWidth: balance.attackVisuals.lineWidth,
    hurtRadius,
  });
  const bar = createBossBar(scene, { name: pokemon.name, markRatio: rules.phaseThreshold });
  const visuals = createPhaseVisuals(scene, { boss, visuals: rules.visuals });
  const state = {
    brain: createBossBrain(),
    prepared: null,
    entry: null,
    leaderId: null,
    cycleType: null,
    cycleMs: 0,
    over: false,
  };

  function live() {
    return {
      boss: positionOf(boss.actor),
      player: positionOf(squad.fighter.actor),
      arena,
      field,
      hazards: runner.hazards(),
      roll,
      hurtRadius,
      reach: (ms) => (reachSpeed * ms) / MS_PER_SECOND,
      attempts: rules.teleport.attempts,
      teleportDistance: rules.teleport.playerDistance,
    };
  }

  const runner = createPlanRunner({
    telegraphs,
    attacks,
    combat,
    boss,
    foes: () => fighters.foesOf(boss),
    hurtRadius,
    colorOf,
    now: context.now,
    live,
  });

  function leaderType() {
    return pokedex.getPokemon(squad.fighter.combatant.pokemonId).types[0];
  }

  function launch(entry) {
    const situation = live();
    const prepared = prepareAttack(entry, state.brain.phase, {
      rules,
      patternFor: pokedex.bossPatternForType,
      moveFor: pokedex.attackForType,
      situation,
      leaderType: leaderType(),
      cycleType: state.cycleType,
    });
    Object.assign(state, { entry, prepared, leaderId: squad.fighter.combatant.pokemonId });
    boss.actor.behavior.hold();
    runner.start(prepared.plan, prepared.attack);
  }

  function roam() {
    const player = positionOf(squad.fighter.actor);
    const from = feetOf(boss.actor);
    const destination = findPoint({
      attempts: rules.roam.attempts,
      propose: () => randomPointIn(field, roll),
      isValid: (point) =>
        distanceBetween(point, player) >= rules.roam.playerDistance &&
        terrain.hasWalkingLine(from, point),
      fallback: null,
    });
    boss.actor.behavior.roamTo(destination, phases[state.brain.phase].moveSpeedRatio);
  }

  function clearBattlefield() {
    runner.cancel();
    runner.clearZones();
    telegraphs.clear();
    attacks.clearFrom(boss);
  }

  const COMMANDS = {
    [BRAIN_COMMANDS.attack]: ({ attackId }) =>
      launch(brainRules.attacks.find((entry) => entry.id === attackId)),
    [BRAIN_COMMANDS.phaseChange]: () => {
      clearBattlefield();
      boss.actor.behavior.hold();
      boss.shielded = true;
      visuals.enterSecondPhase();
      context.onSecondPhase();
    },
    [BRAIN_COMMANDS.phaseReady]: () => {
      boss.shielded = false;
      if (cyclesType(patterns, state.brain.phase)) cycleType();
      roam();
    },
  };

  function cycleType() {
    const choices = cycleChoices.filter((type) => type !== state.cycleType);
    state.cycleType = pickOne(choices, roll);
    state.cycleMs = 0;
    const copiedTypes = patterns.map((pattern) =>
      isCopyPattern(pattern) ? state.cycleType : pattern.type,
    );
    boss.combatant = { ...boss.combatant, types: [...new Set(copiedTypes)] };
    visuals.showType(colorOf(state.cycleType));
  }

  function followLeaderSwitch() {
    const leaderId = squad.fighter.combatant.pokemonId;
    if (leaderId === state.leaderId || !state.prepared?.followsLeader || !runner.isRunning())
      return;
    runner.cancel();
    telegraphs.clear();
    launch(state.entry);
  }

  function advanceCycle(delta) {
    if (state.cycleType === null) return;
    state.cycleMs += delta;
    if (state.cycleMs >= rules.copy.cycleMs) cycleType();
  }

  function think(delta) {
    const { health, statuses } = boss.combatant;
    const input = {
      delta,
      healthRatio: health.current / health.max,
      pace: speedMultiplierOf(statuses),
      roll,
    };
    const { brain, command } = stepBrain(state.brain, input, brainRules);
    state.brain = brain;
    if (command) COMMANDS[command.kind](command);
  }

  function update(delta) {
    if (state.over) return;
    telegraphs.update(delta);
    const finished = runner.update(delta);
    if (state.over) return;
    if (finished) {
      state.brain = finishAttack(state.brain, brainRules);
      roam();
    }
    followLeaderSwitch();
    advanceCycle(delta);
    think(delta);
    visuals.update();
    const typeColor = state.cycleType === null ? null : colorOf(state.cycleType);
    bar.update({
      health: boss.combatant.health,
      phase: state.brain.phase,
      shielded: Boolean(boss.shielded),
      typeColor,
    });
  }

  function end() {
    if (state.over) return;
    state.over = true;
    state.brain = defeatBrain(state.brain);
    clearBattlefield();
    bar.destroy();
    visuals.destroy();
  }

  return {
    begin() {
      state.brain = startFight(state.brain, brainRules);
      roam();
    },
    update,
    end,
    isOver: () => state.over,
  };
}
