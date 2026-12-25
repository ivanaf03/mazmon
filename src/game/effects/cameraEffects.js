const SETTINGS_KEY = 'settings';

export function shakeCamera(scene, durationMs, intensity) {
  if (scene.registry.get(SETTINGS_KEY).screenShake) scene.cameras.main.shake(durationMs, intensity);
}

export function flashCamera(scene, durationMs) {
  if (scene.registry.get(SETTINGS_KEY).flashes) scene.cameras.main.flash(durationMs);
}
