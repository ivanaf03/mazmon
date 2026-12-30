import { DEPTHS, HUD_STRIP, TEXT_STYLES } from './theme.js';
import { centerOfArea, playAreaOf } from './viewport.js';

export const HINT_IDS = Object.freeze({
  move: 'move',
  aim: 'aim',
  attack: 'attack',
  map: 'map',
  switch: 'switch',
  bag: 'bag',
  stats: 'stats',
});

const ORDER = [
  HINT_IDS.move,
  HINT_IDS.aim,
  HINT_IDS.attack,
  HINT_IDS.switch,
  HINT_IDS.bag,
  HINT_IDS.map,
  HINT_IDS.stats,
];
const DOOR_ROW_HEIGHT = 16;
const BOTTOM_MARGIN = HUD_STRIP.height + DOOR_ROW_HEIGHT + 12;
const AIM_DISTANCE = 24;
const TEAM_OF_ONE = 1;

const IS_USEFUL = {
  [HINT_IDS.switch]: ({ teamSize }) => teamSize > TEAM_OF_ONE,
  [HINT_IDS.stats]: ({ teamSize }) => teamSize > TEAM_OF_ONE,
  [HINT_IDS.bag]: ({ hasItems }) => hasItems,
  [HINT_IDS.map]: ({ isRoomCleared }) => isRoomCleared,
};

function aimMoved(start, aim) {
  return Math.hypot(aim.x - start.x, aim.y - start.y) > AIM_DISTANCE;
}

export function createHints(scene, { text, seen, onSeen }) {
  let pending = ORDER.filter((id) => !seen.includes(id));
  let aimStart = null;
  const area = playAreaOf(scene);
  const label = scene.add
    .text(centerOfArea(area).x, area.y + area.height - BOTTOM_MARGIN, '', TEXT_STYLES.plate)
    .setOrigin(0.5)
    .setDepth(DEPTHS.interface)
    .setVisible(false);

  function show(situation) {
    const current = situation.isBossFight
      ? undefined
      : pending.find((id) => IS_USEFUL[id]?.(situation) ?? true);
    label.setVisible(current !== undefined);
    if (current !== undefined) label.setText(text[current]);
  }

  function done(id) {
    if (!pending.includes(id)) return;
    pending = pending.filter((pendingId) => pendingId !== id);
    onSeen(id);
  }

  function observe(intents, situation) {
    aimStart ??= { x: intents.aim.x, y: intents.aim.y };
    if (intents.move.x !== 0 || intents.move.y !== 0) done(HINT_IDS.move);
    if (intents.isAiming && aimMoved(aimStart, intents.aim)) done(HINT_IDS.aim);
    if (intents.primary || intents.secondary) done(HINT_IDS.attack);
    show(situation);
  }

  return { observe, done };
}
