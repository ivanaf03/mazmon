const SETTINGS_KEY = 'settings';

function allows(scene, key) {
  const settings = scene.registry.get(SETTINGS_KEY);
  return settings[key] && !settings.reducedEffects;
}

export function shakeCamera(scene, durationMs, intensity) {
  if (allows(scene, 'screenShake')) scene.cameras.main.shake(durationMs, intensity);
}

export function flashCamera(scene, durationMs) {
  if (allows(scene, 'flashes')) scene.cameras.main.flash(durationMs);
}
