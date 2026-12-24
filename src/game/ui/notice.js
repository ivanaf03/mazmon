import { TEXT_STYLES } from './style.js';

const NOTICE_MS = 2000;
const NOTICE_Y_RATIO = 0.3;

export function showNotice(scene, message) {
  const notice = scene.add
    .text(scene.scale.width / 2, scene.scale.height * NOTICE_Y_RATIO, message, TEXT_STYLES.chip)
    .setOrigin(0.5);
  scene.time.delayedCall(NOTICE_MS, () => notice.destroy());
}
