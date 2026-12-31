import { circleArea } from '../../core/combat/boss/areas.js';
import { reinforceAt } from '../../core/dungeon/waves.js';
import { EFFECT_LIGHT, FILLS } from '../ui/theme.js';
import { arrivalPositions, spawnWave } from './roomSpawns.js';

const FIRST_LATER_WAVE = 1;
const NOTHING = () => {};

export function createWaveDirector(
  scene,
  { context, waves: firstWaves, player, group, effects, telegraphs },
) {
  const { reinforcements, enemies: limits } = context.balance.dungeon.encounters;
  const { markMs, markRadius } = reinforcements;
  let pace = {
    maxAlive: limits.maxAlive,
    callAt: reinforceAt(context.visit.level, reinforcements),
    onWave: NOTHING,
  };
  let waves = firstWaves;
  let next = FIRST_LATER_WAVE;
  let reserve = [];
  let pending = false;

  function markArrival({ x, y }) {
    const feet = { x, y: y + context.balance.actor.feet.belowCenter };
    telegraphs.warn(circleArea(feet, markRadius), { color: FILLS.reinforcement }, markMs);
  }

  function arrive(wave, positions) {
    pending = false;
    spawnWave(scene, context, { wave, positions, player: player(), group }).forEach(({ actor }) =>
      effects.flash(
        { x: actor.x, y: actor.y },
        { color: EFFECT_LIGHT.highlight, radius: actor.width / 2 },
      ),
    );
  }

  function callIn(size) {
    const wave = reserve.slice(0, size);
    reserve = reserve.slice(size);
    pending = true;
    const positions = arrivalPositions(context, { wave, player: player() });
    positions.forEach(markArrival);
    scene.time.delayedCall(markMs, () => arrive(wave, positions));
  }

  function callNext(free) {
    if (reserve.length === 0) {
      reserve = waves[next];
      pace.onWave({ index: next, count: reserve.length });
      next += 1;
    }
    callIn(free);
  }

  return {
    total: () => waves.length,
    current: () => (waves.length > 0 ? next : null),
    isDone: () => !pending && reserve.length === 0 && next >= waves.length,
    onDefeat(alive) {
      if (pending) return;
      const isWaveDue = next < waves.length && alive <= pace.callAt;
      const free = pace.maxAlive - alive;
      if (free > 0 && (reserve.length > 0 || isWaveDue)) callNext(free);
    },
    ambush(ambushWaves, ownPace) {
      waves = ambushWaves;
      pace = { ...pace, ...ownPace };
      next = 0;
      callNext(pace.maxAlive);
    },
  };
}
