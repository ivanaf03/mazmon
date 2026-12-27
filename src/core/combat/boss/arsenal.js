import { pickOne } from '../../random/pick.js';
import { flightMsOf, leadPoint } from '../../tactics/aim.js';
import { distanceBetween } from '../geometry.js';
import { clampToArena } from './arena.js';
import { bossMoveAttack, bossPatternAttack } from './bossStats.js';
import { COPY_FORMATION, planAttack } from './formations/index.js';
import { planMove } from './formations/move.js';

export const ATTACK_KINDS = Object.freeze({
  pattern: 'pattern',
  move: 'move',
  typeWave: 'typeWave',
});

const COPY_SOURCES = Object.freeze({ leader: 'leader', cycle: 'cycle' });

export function isCopyPattern(pattern) {
  return pattern.formation === COPY_FORMATION;
}

function patternsIn(patternSet, phase) {
  return patternSet.patterns.filter((pattern) => pattern.phases[phase]);
}

function isLargePattern(pattern, phase, largeFormations) {
  if (isCopyPattern(pattern)) return pattern.phases[phase].source === COPY_SOURCES.cycle;
  return largeFormations.includes(pattern.formation);
}

export function bossAttackList(patternSets, phase, { attackWeights: weights, pair }) {
  return patternSets.flatMap((patternSet) => {
    const { type } = patternSet;
    const available = patternsIn(patternSet, phase);
    const patterns = available.map((pattern) => ({
      id: `${type}:${pattern.id}`,
      kind: ATTACK_KINDS.pattern,
      type,
      pattern,
      weight: weights.pattern / available.length,
      repeats: isCopyPattern(pattern),
      isLarge: isLargePattern(pattern, phase, pair.largeFormations),
    }));
    const move = {
      id: `${type}:move`,
      kind: ATTACK_KINDS.move,
      type,
      weight: weights.move,
      isLarge: false,
    };
    return [...patterns, move];
  });
}

export function copiesPatterns(patternSet) {
  return patternSet.patterns.some(isCopyPattern);
}

export function cycledFromStart(patternSet) {
  const patterns = patternSet.patterns.map((pattern) =>
    isCopyPattern(pattern)
      ? { ...pattern, phases: { ...pattern.phases, first: pattern.phases.second } }
      : pattern,
  );
  return { ...patternSet, patterns };
}

export function typeWaveEntry(pattern, type) {
  return {
    id: `${type}:${pattern.id}`,
    kind: ATTACK_KINDS.typeWave,
    type,
    pattern,
    weight: 1,
    repeats: true,
    isLarge: true,
  };
}

export function isTypeWave({ kind }) {
  return kind === ATTACK_KINDS.typeWave;
}

export function copyableTypes(patternSets) {
  return patternSets.filter((patternSet) => !copiesPatterns(patternSet)).map(({ type }) => type);
}

function leadingAim({ player, playerVelocity, boss, arena }, { attack, warnMs, lead }) {
  const delayMs = warnMs + flightMsOf(attack, distanceBetween(boss, player));
  return clampToArena(leadPoint(player, playerVelocity, { ...lead, delayMs }), arena);
}

function prepareMove(type, phase, context) {
  const { move, tactics } = context.rules;
  const warnMs = move.warningMs[phase];
  const attack = bossMoveAttack(context.moveFor(type), {
    move,
    damageMultiplier: context.damageMultiplier,
  });
  const plan = planMove({
    warnMs,
    repeat: move.repeat[phase],
    repeatGapMs: move.repeatGapMs,
    aimAt: (live) => leadingAim(live, { attack, warnMs, lead: tactics.lead }),
  });
  return { plan, attack, followsLeader: false };
}

function preparePattern({ type, pattern }, phase, context) {
  if (!isCopyPattern(pattern)) {
    const attack = bossPatternAttack(pattern, {
      type,
      damageMultiplier: context.damageMultiplier,
    });
    const plan = planAttack(pattern, {
      phase,
      slowdown: context.slowdown,
      situation: context.situation,
    });
    return { plan, attack, followsLeader: false };
  }
  if (pattern.phases[phase].source === COPY_SOURCES.leader) {
    return { ...prepareMove(context.leaderType, phase, context), followsLeader: true };
  }
  const { cycleType, patternsFor, situation } = context;
  const copied = pickOne(patternsIn(patternsFor(cycleType), phase), situation.roll);
  return preparePattern({ type: cycleType, pattern: copied }, phase, context);
}

export function prepareAttack(entry, phase, context) {
  if (entry.kind === ATTACK_KINDS.move) return prepareMove(entry.type, phase, context);
  const type = isTypeWave(entry) ? context.cycleType : entry.type;
  return preparePattern({ type, pattern: entry.pattern }, phase, context);
}

export function cyclesType(patternSets, phase) {
  return patternSets
    .flatMap((patternSet) => patternsIn(patternSet, phase))
    .some(
      (pattern) => isCopyPattern(pattern) && pattern.phases[phase].source === COPY_SOURCES.cycle,
    );
}
