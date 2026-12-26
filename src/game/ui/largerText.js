const SETTINGS_KEY = 'settings';

export function usesLargerText(scene) {
  return scene.registry.get(SETTINGS_KEY)?.largerText === true;
}
