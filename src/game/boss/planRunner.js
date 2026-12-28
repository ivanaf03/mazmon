import {
  areaContains,
  areaOrigin,
  ringBandContains,
  waveFront,
} from '../../core/combat/boss/areas.js';
import { bossShotAttack } from '../../core/combat/boss/bossStats.js';
import { STEP_KINDS } from '../../core/combat/boss/formations/waves.js';

const MS_PER_SECOND = 1000;
const CHARGE_ANIMATION = 'charge';
const ATTACK_ANIMATION = 'attack';

function travelMsOf(ring, speed) {
  return ((ring.outerRadius - ring.innerRadius) / speed) * MS_PER_SECOND;
}

export function createPlanRunner(context) {
  const { telegraphs, attacks, combat, boss, foes, hurtRadius, colorOf, now } = context;
  const { motion, decoys, cocoon, zones } = context;
  let current = null;

  function strikeWhere(contains, attack, origin) {
    for (const foe of foes()) {
      if (foe.alive && contains(foe.actor)) combat.strike(boss, foe, attack, origin);
    }
  }

  const lookOf = ({ type }) => ({ type, color: colorOf(type) });

  function strikeAreas({ areas, linger }, attack) {
    const look = lookOf(attack);
    areas.forEach((area) => telegraphs.flash(area, look));
    for (const area of areas)
      strikeWhere((point) => areaContains(area, point, hurtRadius), attack, areaOrigin(area));
    if (current) zones.leave(areas, linger, look);
  }

  function standing({ launches }) {
    return launches.filter(({ decoy }) => decoy === undefined || decoys.isStanding(decoy));
  }

  const HITS = {
    [STEP_KINDS.strike]: strikeAreas,
    [STEP_KINDS.teleport]: (step, attack) => {
      motion.teleport(step.destination);
      strikeAreas(step, attack);
    },
    [STEP_KINDS.clones]: (step, attack) => {
      motion.teleport(step.destination);
      decoys.show({ positions: step.decoys, lifeMs: step.lifeMs });
      strikeAreas(step, attack);
    },
    [STEP_KINDS.dash]: (step, attack) => {
      motion.lunge(step);
      strikeAreas(step, attack);
    },
    [STEP_KINDS.cocoon]: (step, attack) => {
      const running = current;
      const onBroken = () => {
        running.interrupted = true;
      };
      cocoon.raise(step, { color: colorOf(attack.type), onBroken });
    },
    [STEP_KINDS.shots]: (step, attack) =>
      attacks.shoot(boss, bossShotAttack(attack, step), standing(step)),
    [STEP_KINDS.move]: (step, attack) => {
      boss.aim = step.aim;
      attacks.perform(boss, attack, step.aim);
    },
    [STEP_KINDS.wave]: (step, attack) => {
      const travelMs = travelMsOf(step.areas[0], step.speed);
      current.waves.push({ step, attack, elapsedMs: 0, travelMs, hitIds: new Set() });
      const pace = { speed: step.speed, thickness: step.thickness };
      telegraphs.wave(step.areas[0], lookOf(attack), { motion: pace, durationMs: travelMs });
    },
  };

  function warnOf(step, attack) {
    const color = colorOf(attack.type);
    if (step.kind === STEP_KINDS.shots)
      telegraphs.shots(standing(step), { color, durationMs: step.warnMs });
    step.areas?.forEach((area) => telegraphs.warn(area, color, step.warnMs));
  }

  function beginDueSteps() {
    while (current.nextIndex < current.plan.steps.length) {
      const planned = current.plan.steps[current.nextIndex];
      if (planned.atMs > current.elapsedMs) return;
      current.nextIndex += 1;
      const step = planned.build(context.live());
      if (!context.isFair(step)) continue;
      warnOf(step, current.attack);
      boss.actor.performOnce(CHARGE_ANIMATION, now());
      current.pending.push({ step, hitAtMs: planned.atMs + step.warnMs });
    }
  }

  function landDueHits() {
    const { attack } = current;
    const due = current.pending.filter((entry) => entry.hitAtMs <= current.elapsedMs);
    current.pending = current.pending.filter((entry) => entry.hitAtMs > current.elapsedMs);
    if (due.length > 0) boss.actor.performOnce(ATTACK_ANIMATION, now());
    for (const { step } of due) {
      if (!current) return;
      HITS[step.kind](step, attack);
    }
  }

  function advanceWaves(delta) {
    for (const wave of current.waves) {
      wave.elapsedMs += delta;
      const ring = wave.step.areas[0];
      const front = waveFront(ring, wave.step, wave.elapsedMs);
      if (!front) continue;
      const contains = (point) => ringBandContains(ring, front, point, hurtRadius);
      for (const foe of foes()) {
        if (!foe.alive || wave.hitIds.has(foe.id) || !contains(foe.actor)) continue;
        wave.hitIds.add(foe.id);
        combat.strike(boss, foe, wave.attack, ring.center);
        if (!current) return;
      }
    }
    current.waves = current.waves.filter((wave) => wave.elapsedMs < wave.travelMs);
  }

  function dangerAreas() {
    if (!current) return [];
    const warned = current.pending.flatMap(({ step }) => step.areas ?? []);
    return [...warned, ...current.waves.flatMap(({ step }) => step.areas)];
  }

  function isFinished() {
    const allStarted = current.nextIndex >= current.plan.steps.length;
    const idle = current.pending.length === 0 && current.waves.length === 0;
    return allStarted && idle && current.elapsedMs >= current.plan.durationMs;
  }

  function update(delta) {
    [zones, motion, decoys, cocoon].forEach((part) => part.update(delta));
    if (!current) return false;
    if (current.interrupted) {
      telegraphs.clear();
      attacks.clearFrom(boss);
      current = null;
      return true;
    }
    current.elapsedMs += delta;
    landDueHits();
    if (!current) return false;
    beginDueSteps();
    advanceWaves(delta);
    if (!current || !isFinished()) return false;
    current = null;
    return true;
  }

  return {
    start(plan, attack) {
      current = { plan, attack, elapsedMs: 0, nextIndex: 0, pending: [], waves: [] };
      beginDueSteps();
    },
    update,
    dangerAreas,
    isRunning: () => current !== null,
    cancel() {
      current = null;
      motion.stop();
      decoys.clear();
      cocoon.drop();
    },
  };
}
