import Phaser from 'phaser';
import { CURSOR_SCALE, CURSOR_STATES, CURSOR_TIPS, cursorFile } from './cursorGeometry.js';

const SETTINGS_KEY = 'settings';
const STYLES = [
  { variable: '--cursor-idle', state: CURSOR_STATES.idle, fallback: 'auto' },
  { variable: '--cursor-use', state: CURSOR_STATES.use, fallback: 'pointer' },
];

function cursorStyle(id, { state, fallback }) {
  const tip = CURSOR_TIPS[id];
  if (!tip) return fallback;
  const { href } = new URL(cursorFile(id, state), document.baseURI);
  return `url("${href}") ${tip.x * CURSOR_SCALE} ${tip.y * CURSOR_SCALE}, ${fallback}`;
}

export function installCursor(game) {
  const { style } = game.scale.parent;
  const apply = ({ cursor }) =>
    STYLES.forEach((look) => style.setProperty(look.variable, cursorStyle(cursor, look)));

  apply(game.registry.get(SETTINGS_KEY));
  game.registry.events.on(Phaser.Data.Events.CHANGE_DATA_KEY + SETTINGS_KEY, (parent, settings) =>
    apply(settings),
  );
}
