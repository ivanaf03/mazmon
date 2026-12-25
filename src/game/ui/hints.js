import { SIDE_PANEL_WIDTH, TEXT_STYLES } from './theme.js';
import { VIEW } from './viewport.js';

export const HINT_IDS = Object.freeze({
  move: 'move',
  aim: 'aim',
  attack: 'attack',
  switch: 'switch',
});

const ORDER = [HINT_IDS.move, HINT_IDS.aim, HINT_IDS.attack, HINT_IDS.switch];
const BOTTOM_MARGIN = 20;
const HINT_DEPTH = 1200;
const AIM_DISTANCE = 24;
const TEAM_OF_ONE = 1;

function aimMoved(start, aim) {
  return Math.hypot(aim.x - start.x, aim.y - start.y) > AIM_DISTANCE;
}

export function createHints(scene, { text, seen, onSeen }) {
  let pending = ORDER.filter((id) => !seen.includes(id));
  let aimStart = null;
  const centerX = SIDE_PANEL_WIDTH + (VIEW.width - SIDE_PANEL_WIDTH) / 2;
  const label = scene.add
    .text(centerX, VIEW.height - BOTTOM_MARGIN, '', TEXT_STYLES.chip)
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(HINT_DEPTH);

  function show(teamSize) {
    const [current] = pending;
    const visible =
      current !== undefined && (current !== HINT_IDS.switch || teamSize > TEAM_OF_ONE);
    label.setVisible(visible);
    if (visible) label.setText(text[current]);
  }

  function done(id) {
    if (!pending.includes(id)) return;
    pending = pending.filter((pendingId) => pendingId !== id);
    onSeen(id);
  }

  function observe(intents, teamSize) {
    aimStart ??= { x: intents.aim.x, y: intents.aim.y };
    if (intents.move.x !== 0 || intents.move.y !== 0) done(HINT_IDS.move);
    if (aimMoved(aimStart, intents.aim)) done(HINT_IDS.aim);
    if (intents.primary || intents.secondary) done(HINT_IDS.attack);
    show(teamSize);
  }

  return { observe, done };
}
