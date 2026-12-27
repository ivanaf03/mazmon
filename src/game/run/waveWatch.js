import { HUD_KEYS } from './hudReport.js';

const ENEMY_TEAM = 'enemy';

export function createWaveWatch(scene, { waves, fighters, isCleared }) {
  let shown = { wave: null, enemies: null };

  function publish(value) {
    scene.registry.set(HUD_KEYS.waves, value);
  }

  function update() {
    const wave = isCleared() ? null : waves.current();
    const enemies = fighters.team(ENEMY_TEAM).length;
    if (wave === shown.wave && enemies === shown.enemies) return;
    shown = { wave, enemies };
    publish(wave === null ? null : { wave, enemies, total: waves.total() });
  }

  publish(null);
  return { update };
}
