const SETTINGS_KEY = 'settings';

export function usesReducedEffects(scene) {
  return scene.registry.get(SETTINGS_KEY)?.reducedEffects === true;
}
