import { bossMoveAttack, bossPatternAttack } from './bossStats.js';
import { COPY_FORMATION, planAttack } from './formations/index.js';
import { planMove } from './formations/move.js';

export const ATTACK_KINDS = Object.freeze({ pattern: 'pattern', move: 'move' });

const COPY_SOURCES = Object.freeze({ leader: 'leader', cycle: 'cycle' });

export function bossAttackList(types, weights) {
  return types.flatMap((type) =>
    Object.values(ATTACK_KINDS).map((kind) => ({
      id: `${type}:${kind}`,
      kind,
      type,
      weight: weights[kind],
    })),
  );
}

export function isCopyPattern(pattern) {
  return pattern.formation === COPY_FORMATION;
}

export function copyableTypes(patterns) {
  return patterns.filter((pattern) => !isCopyPattern(pattern)).map((pattern) => pattern.type);
}

function prepareMove(type, phase, context) {
  const { move } = context.rules;
  const plan = planMove({
    warnMs: move.warningMs[phase],
    repeat: move.repeat[phase],
    repeatGapMs: move.repeatGapMs,
  });
  const attack = bossMoveAttack(context.moveFor(type), context.rules);
  return { plan, attack, followsLeader: false };
}

function preparePattern(type, phase, context) {
  const pattern = context.patternFor(type);
  if (!isCopyPattern(pattern)) {
    const attack = bossPatternAttack(pattern, {
      type,
      damageMultiplier: context.rules.damageMultiplier,
    });
    return { plan: planAttack(pattern, phase, context.situation), attack, followsLeader: false };
  }
  if (pattern.phases[phase].source === COPY_SOURCES.leader) {
    return { ...prepareMove(context.leaderType, phase, context), followsLeader: true };
  }
  return preparePattern(context.cycleType, phase, context);
}

export function prepareAttack(entry, phase, context) {
  if (entry.kind === ATTACK_KINDS.move) return prepareMove(entry.type, phase, context);
  return preparePattern(entry.type, phase, context);
}

export function cyclesType(patterns, phase) {
  return patterns.some(
    (pattern) => isCopyPattern(pattern) && pattern.phases[phase].source === COPY_SOURCES.cycle,
  );
}
