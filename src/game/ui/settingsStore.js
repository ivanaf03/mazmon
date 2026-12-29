import { SAVE_KINDS } from '../../core/run/saveFormat.js';

export const SETTINGS_KEY = 'settings';

export function changeSettings(registry, changes) {
  const settings = { ...registry.get(SETTINGS_KEY), ...changes };
  registry.set(SETTINGS_KEY, settings);
  registry.get('saves').save(SAVE_KINDS.settings, settings);
  return settings;
}
