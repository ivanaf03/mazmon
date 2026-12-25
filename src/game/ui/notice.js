import { AMBIENT_LOOPS, TEXT_STYLES } from './theme.js';
import { centerOfArea, playAreaOf } from './viewport.js';

const NOTICE_MS = AMBIENT_LOOPS.noticeHold;
const NOTICE_Y_RATIO = 0.3;

export function showNotice(scene, message) {
  const area = playAreaOf(scene);
  const notice = scene.add
    .text(centerOfArea(area).x, area.y + area.height * NOTICE_Y_RATIO, message, TEXT_STYLES.chip)
    .setOrigin(0.5);
  scene.time.delayedCall(NOTICE_MS, () => notice.destroy());
}
