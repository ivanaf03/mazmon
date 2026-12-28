import Phaser from 'phaser';

export const ACCOUNT_STATE_KEY = 'accountState';

export function watchAccountState(scene, onChange) {
  const { registry } = scene;
  const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + ACCOUNT_STATE_KEY;
  const listener = (parent, state) => onChange(state);
  registry.events.on(eventName, listener);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => registry.events.off(eventName, listener));
}
