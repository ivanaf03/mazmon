import { tileOf } from '../../core/rooms/tiles.js';
import { EFFECT_LIGHT } from '../ui/theme.js';
import { spawnWave } from './roomSpawns.js';

const FIRST_LATER_WAVE = 1;

export function createWaveDirector(scene, { context, waves, player, effects }) {
  let next = FIRST_LATER_WAVE;
  let pending = false;

  function spawnNext() {
    const wave = waves[next];
    next += 1;
    pending = false;
    const playerTile = tileOf(context.room.model, context.room.toLocal(player().actor.body.center));
    const enemies = spawnWave(scene, context, { wave, player: player(), playerTile });
    enemies.forEach(({ actor }) =>
      effects.flash(
        { x: actor.x, y: actor.y },
        { color: EFFECT_LIGHT.highlight, radius: actor.width / 2 },
      ),
    );
  }

  return {
    total: waves.length,
    current: () => (waves.length > 0 ? next : null),
    hasMore: () => next < waves.length,
    advance() {
      if (pending) return;
      pending = true;
      scene.time.delayedCall(context.balance.dungeon.encounters.waveDelayMs, spawnNext);
    },
  };
}
