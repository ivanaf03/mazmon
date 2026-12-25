import { TEXT_STYLES } from './theme.js';
import { VIEW } from './viewport.js';

const NOTICE_MS = 2000;
const NOTICE_Y_RATIO = 0.3;

export function showNotice(scene, message) {
  const notice = scene.add
    .text(VIEW.width / 2, VIEW.height * NOTICE_Y_RATIO, message, TEXT_STYLES.chip)
    .setOrigin(0.5);
  scene.time.delayedCall(NOTICE_MS, () => notice.destroy());
}
