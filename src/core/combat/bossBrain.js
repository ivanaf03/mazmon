import { pickWeighted } from '../random/pick.js';

export const BOSS_MODES = Object.freeze({
  intro: 'intro',
  wait: 'wait',
  attack: 'attack',
  phaseChange: 'phaseChange',
  defeated: 'defeated',
});

export const BOSS_PHASES = Object.freeze({ first: 'first', second: 'second' });

export const BRAIN_COMMANDS = Object.freeze({
  attack: 'attack',
  phaseChange: 'phaseChange',
  phaseReady: 'phaseReady',
});

const NO_COMMAND = null;

export function createBossBrain() {
  return {
    mode: BOSS_MODES.intro,
    phase: BOSS_PHASES.first,
    timerMs: 0,
    history: [],
    attackId: null,
  };
}

export function startFight(brain, rules) {
  if (brain.mode !== BOSS_MODES.intro) return brain;
  return { ...brain, mode: BOSS_MODES.wait, timerMs: rules.openingWaitMs };
}

export function finishAttack(brain, rules) {
  if (brain.mode !== BOSS_MODES.attack) return brain;
  return { ...brain, mode: BOSS_MODES.wait, timerMs: rules.waitMs[brain.phase], attackId: null };
}

export function defeatBrain(brain) {
  return { ...brain, mode: BOSS_MODES.defeated, attackId: null };
}

function isBanned(attackId, history, maxRepeats) {
  const recent = history.slice(-maxRepeats);
  return recent.length === maxRepeats && recent.every((previous) => previous === attackId);
}

export function chooseAttack(attacks, history, { maxRepeats, roll, allows, fit }) {
  const launchable = attacks.filter(allows);
  if (launchable.length === 0) return null;
  const allowed = launchable.filter(
    (attack) => attack.repeats || !isBanned(attack.id, history, maxRepeats),
  );
  const candidates = allowed.length > 0 ? allowed : launchable;
  return pickWeighted(candidates, (attack) => attack.weight * fit(attack), roll).id;
}

function enterPhaseChange(brain, rules) {
  const next = {
    ...brain,
    mode: BOSS_MODES.phaseChange,
    timerMs: rules.phaseChangeMs,
    attackId: null,
  };
  return { brain: next, command: { kind: BRAIN_COMMANDS.phaseChange } };
}

function tickPhaseChange(brain, delta, rules) {
  const timerMs = brain.timerMs - delta;
  if (timerMs > 0) return { brain: { ...brain, timerMs }, command: NO_COMMAND };
  const next = {
    ...brain,
    phase: BOSS_PHASES.second,
    mode: BOSS_MODES.wait,
    timerMs: rules.openingWaitMs,
  };
  return { brain: next, command: { kind: BRAIN_COMMANDS.phaseReady } };
}

function tickWait(brain, { delta, pace, roll, allows, fit }, rules) {
  const timerMs = brain.timerMs - delta * pace;
  if (timerMs > 0) return { brain: { ...brain, timerMs }, command: NO_COMMAND };
  const attackId = chooseAttack(rules.attacks[brain.phase], brain.history, {
    maxRepeats: rules.maxRepeats,
    roll,
    allows,
    fit,
  });
  if (attackId === null) return { brain: { ...brain, timerMs: 0 }, command: NO_COMMAND };
  const history = [...brain.history, attackId].slice(-rules.maxRepeats);
  const next = { ...brain, mode: BOSS_MODES.attack, timerMs: 0, attackId, history };
  return { brain: next, command: { kind: BRAIN_COMMANDS.attack, attackId } };
}

function shouldChangePhase(brain, healthRatio, rules) {
  return brain.phase === BOSS_PHASES.first && healthRatio <= rules.phaseThreshold;
}

export function stepBrain(brain, input, rules) {
  const idle = brain.mode === BOSS_MODES.intro || brain.mode === BOSS_MODES.defeated;
  if (idle) return { brain, command: NO_COMMAND };
  if (brain.mode === BOSS_MODES.phaseChange) return tickPhaseChange(brain, input.delta, rules);
  if (shouldChangePhase(brain, input.healthRatio, rules)) return enterPhaseChange(brain, rules);
  if (brain.mode === BOSS_MODES.wait) return tickWait(brain, input, rules);
  return { brain, command: NO_COMMAND };
}
