import { HUD_KEYS, HUD_SCENE } from '../run/hudReport.js';
import { AMBIENT_LOOPS, DEPTHS, TEXT_STYLES } from './theme.js';
import { centerOfArea, playAreaOf } from './viewport.js';

const NOTICE_MS = AMBIENT_LOOPS.noticeHold;
const NOTICE_Y_RATIO = 0.3;
const visibleByScene = new WeakMap();

function visibleNotices(scene) {
  return (visibleByScene.get(scene) ?? []).filter((notice) => notice.active);
}

export function drawNotice(scene, message) {
  const area = playAreaOf(scene);
  const notice = scene.add
    .text(centerOfArea(area).x, area.y + area.height * NOTICE_Y_RATIO, message, TEXT_STYLES.plate)
    .setOrigin(0.5)
    .setDepth(DEPTHS.notices);
  const older = visibleNotices(scene);
  older.forEach((other) => other.setY(other.y - notice.height));
  visibleByScene.set(scene, [...older, notice]);
  scene.time.delayedCall(NOTICE_MS, () => notice.destroy());
}

export function showNotice(scene, message) {
  if (scene.scene.isActive(HUD_SCENE)) scene.registry.set(HUD_KEYS.notice, message);
  else drawNotice(scene, message);
}
