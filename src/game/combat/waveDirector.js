import { circleArea } from '../../core/combat/boss/areas.js';
import { reinforceAt } from '../../core/dungeon/waves.js';
import { tileOf } from '../../core/rooms/tiles.js';
import { EFFECT_LIGHT, FILLS } from '../ui/theme.js';
import { spawnWave, wavePositions } from './roomSpawns.js';

const FIRST_LATER_WAVE = 1;

export function createWaveDirector(
  scene,
  { context, waves: firstWaves, player, group, effects, telegraphs },
) {
  const { reinforcements, enemies: limits } = context.balance.dungeon.encounters;
  const { markMs, markRadius } = reinforcements;
  const callAt = reinforceAt(context.visit.level, reinforcements);
  let waves = firstWaves;
  let next = FIRST_LATER_WAVE;
  let reserve = [];
  let pending = false;

  function markArrival({ x, y }) {
    const feet = { x, y: y + context.balance.actor.feet.belowCenter };
    telegraphs.warn(circleArea(feet, markRadius), FILLS.reinforcement, markMs);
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
    const { room } = context;
    const playerTile = tileOf(room.model, room.toLocal(player().actor.body.center));
    const positions = wavePositions(context, { wave, playerTile, moment: 'later' });
    positions.forEach(markArrival);
    scene.time.delayedCall(markMs, () => arrive(wave, positions));
  }

  function callNext(free) {
    if (reserve.length === 0) {
      reserve = waves[next];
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
      const isWaveDue = next < waves.length && alive <= callAt;
      const free = limits.maxAlive - alive;
      if (free > 0 && (reserve.length > 0 || isWaveDue)) callNext(free);
    },
    ambush(ambushWaves) {
      waves = ambushWaves;
      next = 0;
      callNext(limits.maxAlive);
    },
  };
}
