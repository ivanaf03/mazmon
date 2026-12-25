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
  const zones = [];
  let current = null;

  function strikeWhere(contains, attack, origin) {
    for (const foe of foes()) {
      if (foe.alive && contains(foe.actor)) combat.strike(boss, foe, attack, origin);
    }
  }

  function strikeAreas(areas, attack) {
    const color = colorOf(attack.type);
    areas.forEach((area) => telegraphs.flash(area, color));
    for (const area of areas)
      strikeWhere((point) => areaContains(area, point, hurtRadius), attack, areaOrigin(area));
  }

  function leaveZones(step, attack) {
    if (!step.linger) return;
    for (const area of step.areas) {
      zones.push({
        area,
        attack,
        remainingMs: step.linger.durationMs,
        sinceTickMs: 0,
        linger: step.linger,
      });
      telegraphs.zone(area, colorOf(attack.type), step.linger.durationMs);
    }
  }

  const HITS = {
    [STEP_KINDS.strike]: (step, attack) => {
      strikeAreas(step.areas, attack);
      if (current) leaveZones(step, attack);
    },
    [STEP_KINDS.teleport]: (step, attack) => {
      boss.actor.teleport(step.destination);
      strikeAreas(step.areas, attack);
    },
    [STEP_KINDS.dash]: (step, attack) => {
      boss.actor.lunge(step.destination, step.dashMs, now());
      strikeAreas(step.areas, attack);
    },
    [STEP_KINDS.shots]: (step, attack) =>
      attacks.shoot(boss, bossShotAttack(attack, step), step.angles),
    [STEP_KINDS.move]: (step, attack) => {
      boss.aim = step.aim;
      attacks.perform(boss, attack, step.aim);
    },
    [STEP_KINDS.wave]: (step, attack) => {
      const travelMs = travelMsOf(step.areas[0], step.speed);
      current.waves.push({ step, attack, elapsedMs: 0, travelMs, hitIds: new Set() });
      const motion = { speed: step.speed, thickness: step.thickness };
      telegraphs.wave(step.areas[0], colorOf(attack.type), { motion, durationMs: travelMs });
    },
  };

  function warnOf(step, attack) {
    const color = colorOf(attack.type);
    if (step.kind === STEP_KINDS.shots)
      telegraphs.shots(step.origin, step.angles, { color, durationMs: step.warnMs });
    if (step.kind === STEP_KINDS.move) attacks.warn(boss, attack, step.aim, step.warnMs);
    step.areas?.forEach((area) => telegraphs.warn(area, color, step.warnMs));
  }

  function beginDueSteps() {
    while (current.nextIndex < current.plan.steps.length) {
      const planned = current.plan.steps[current.nextIndex];
      if (planned.atMs > current.elapsedMs) return;
      current.nextIndex += 1;
      const step = planned.build(context.live());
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

  function tickZones(delta) {
    for (const zone of zones) {
      zone.remainingMs -= delta;
      zone.sinceTickMs += delta;
      if (zone.sinceTickMs < zone.linger.tickMs) continue;
      zone.sinceTickMs -= zone.linger.tickMs;
      for (const foe of foes()) {
        if (foe.alive && areaContains(zone.area, foe.actor, hurtRadius))
          combat.hurt(boss, foe, zone.linger.power);
      }
    }
    zones.splice(0, zones.length, ...zones.filter((zone) => zone.remainingMs > 0));
  }

  function isFinished() {
    const allStarted = current.nextIndex >= current.plan.steps.length;
    const idle = current.pending.length === 0 && current.waves.length === 0;
    return allStarted && idle && current.elapsedMs >= current.plan.durationMs;
  }

  function update(delta) {
    tickZones(delta);
    if (!current) return false;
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
    hazards: () => zones.map((zone) => zone.area),
    isRunning: () => current !== null,
    cancel() {
      current = null;
    },
    clearZones() {
      zones.splice(0, zones.length);
    },
  };
}
