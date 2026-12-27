import { arenaOf, shiftArena } from '../../core/combat/boss/arena.js';
import {
  bossAttackList,
  copyableTypes,
  cycledFromStart,
  cyclesType,
  prepareAttack,
  typeWaveEntry,
} from '../../core/combat/boss/arsenal.js';
import { bossPhaseRules, slowestSpeedOf } from '../../core/combat/boss/bossStats.js';
import { speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import {
  BOSS_MODES,
  BOSS_PHASES,
  BRAIN_COMMANDS,
  createBossBrain,
  defeatBrain,
  finishAttack,
  startFight,
  stepBrain,
} from '../../core/combat/bossBrain.js';
import { createBossRig } from './bossRig.js';
import { createBossStance } from './bossStance.js';
import { createTypeCycle } from './typeCycle.js';

const MS_PER_SECOND = 1000;
const ROOM_ORIGIN = Object.freeze({ x: 0, y: 0 });
const NORMAL_HASTE = 1;
const FASTEST_SLOWDOWN = 1;

function positionOf(actor) {
  return { x: actor.x, y: actor.y };
}

function patternSetsFor({ types }, { typeCycle }, pokedex) {
  const patternSets = types.map(pokedex.bossPatternsForType);
  return typeCycle ? patternSets.map(cycledFromStart) : patternSets;
}

function brainRulesFor(patternSets, { rules, phases, typeCycle }) {
  const waves = typeCycle ? [typeWaveEntry(typeCycle.wave, patternSets[0].type)] : [];
  const attacks = Object.values(BOSS_PHASES).map((phase) => [
    phase,
    [...bossAttackList(patternSets, phase, rules), ...waves],
  ]);
  return {
    attacks: Object.fromEntries(attacks),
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
  const { boss, pokemon, bossData, squad, balance, pokedex, room, roll, colorOf } = context;
  const { damageMultiplier, director } = context;
  const rules = balance.boss;
  const hurtRadius = balance.actor.hurtRadius;
  const phases = bossPhaseRules(rules.phases, bossData.phases, context.waitMultiplier);
  const { typeCycle } = bossData;
  const patternSets = patternSetsFor(pokemon, bossData, pokedex);
  const brainRules = brainRulesFor(patternSets, { rules, phases, typeCycle });
  const { arena, field } = arenasOf(room, rules.arenaMargin);
  const reachSpeed = slowestSpeedOf(balance.formulas, rules.slowestSpeedRating);
  const state = {
    brain: createBossBrain(),
    prepared: null,
    entry: null,
    leaderId: null,
    haste: NORMAL_HASTE,
    over: false,
  };

  function live() {
    return {
      boss: positionOf(boss.actor),
      player: positionOf(squad.fighter.actor),
      playerVelocity: squad.fighter.actor.body.velocity,
      arena,
      field,
      hazards: rig.hazards(),
      roll,
      hurtRadius,
      reach: (ms) => (reachSpeed * ms) / MS_PER_SECOND,
      attempts: rules.teleport.attempts,
      teleportDistance: rules.teleport.playerDistance,
    };
  }

  const rig = createBossRig(scene, {
    ...context,
    live,
    isFair: (step) => director.leavesSafePath(boss.id, step, live()),
  });
  const { runner, bar, visuals } = rig;
  director.join(boss.id, rig.dangerAreas);
  const stance = createBossStance(context, { live, field });
  const paceNow = () => phases[state.brain.phase].moveSpeedRatio;

  const cycle = createTypeCycle({
    patternSets,
    choices: copyableTypes(pokedex.allBossPatterns()),
    cycleMs: () => typeCycle?.cycleMs[state.brain.phase] ?? rules.copy.cycleMs,
    hasWave: Boolean(typeCycle),
    roll,
    onChange(type, types) {
      boss.combatant = { ...boss.combatant, types };
      visuals.showType(colorOf(type));
    },
  });

  function startTypeCycle() {
    if (cyclesType(patternSets, state.brain.phase)) cycle.next();
  }

  function leaderType() {
    return pokedex.getPokemon(squad.fighter.combatant.pokemonId).types[0];
  }

  function slowdownNow() {
    return Math.max(FASTEST_SLOWDOWN, rules.attackSlowdown[state.brain.phase] / state.haste);
  }

  function launch(entry) {
    const situation = live();
    const prepared = prepareAttack(entry, state.brain.phase, {
      rules,
      damageMultiplier,
      slowdown: slowdownNow(),
      patternsFor: pokedex.bossPatternsForType,
      moveFor: pokedex.attackForType,
      situation,
      leaderType: leaderType(),
      cycleType: cycle.current(),
    });
    Object.assign(state, { entry, prepared, leaderId: squad.fighter.combatant.pokemonId });
    boss.actor.behavior.hold();
    director.begin(boss.id, entry);
    cycle.begin(entry);
    runner.start(prepared.plan, prepared.attack);
  }

  const COMMANDS = {
    [BRAIN_COMMANDS.attack]: ({ attackId }) =>
      launch(brainRules.attacks[state.brain.phase].find((entry) => entry.id === attackId)),
    [BRAIN_COMMANDS.phaseChange]: () => {
      rig.clear();
      director.finish(boss.id);
      boss.actor.behavior.hold();
      boss.shielded = true;
      context.onSecondPhase(() => {
        if (!state.over) visuals.enterSecondPhase();
      });
    },
    [BRAIN_COMMANDS.phaseReady]: () => {
      boss.shielded = false;
      startTypeCycle();
      stance.takeStand(paceNow());
    },
  };

  function followLeaderSwitch() {
    const leaderId = squad.fighter.combatant.pokemonId;
    if (leaderId === state.leaderId || !state.prepared?.followsLeader || !runner.isRunning())
      return;
    runner.cancel();
    rig.clearMarks();
    launch(state.entry);
  }

  function think(delta) {
    const { health, statuses } = boss.combatant;
    const input = {
      delta,
      healthRatio: health.current / health.max,
      pace: speedMultiplierOf(statuses) * state.haste,
      roll,
      allows: (entry) => cycle.accepts(entry) && director.allows(boss.id, entry),
      fit: stance.fitOf,
    };
    const { brain, command } = stepBrain(state.brain, input, brainRules);
    state.brain = brain;
    if (command) COMMANDS[command.kind](command);
  }

  function update(delta) {
    if (state.over) return;
    rig.updateMarks(delta);
    const finished = runner.update(delta);
    if (state.over) return;
    if (finished) {
      director.finish(boss.id);
      cycle.finish();
      state.brain = finishAttack(state.brain, brainRules);
      stance.takeStand(paceNow());
    }
    if (state.brain.mode === BOSS_MODES.wait) stance.keepMoving(paceNow());
    followLeaderSwitch();
    cycle.advance(delta);
    think(delta);
    visuals.update();
    const typeColor = cycle.current() === null ? null : colorOf(cycle.current());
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
    director.leave(boss.id);
    state.brain = defeatBrain(state.brain);
    rig.destroy();
  }

  return {
    begin() {
      state.brain = startFight(state.brain, brainRules);
      startTypeCycle();
      stance.takeStand(paceNow());
    },
    update,
    end,
    enrage(haste) {
      state.haste = haste;
      visuals.showSurvivor();
    },
    isOver: () => state.over,
  };
}
