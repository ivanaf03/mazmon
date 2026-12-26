import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { AMBIENT_LOOPS, COLORS, DURATIONS, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const NUDGE = { distance: 3, repeat: 2 };

export function createPromptLine(scene, { reduced }) {
  const centerX = VIEW.width / 2;
  const prompt = scene.add
    .text(centerX, CAPSULE_LAYOUT.promptY, '', TEXT_STYLES.accent)
    .setOrigin(0.5, 0);
  const tip = scene.add
    .text(centerX, CAPSULE_LAYOUT.footerY, '', { ...TEXT_STYLES.muted, align: 'center' })
    .setOrigin(0.5, 0);
  let message = '';
  let warning = null;

  function render() {
    prompt.setText(message).setColor(COLORS.highlight).setX(centerX);
  }

  function clearWarning() {
    scene.tweens.killTweensOf(prompt);
    warning?.remove();
    warning = null;
  }

  return {
    show(words) {
      clearWarning();
      message = words.prompt;
      tip.setText(words.tip);
      render();
    },
    warn(label) {
      clearWarning();
      prompt.setText(label).setColor(COLORS.danger).setX(centerX);
      warning = scene.time.delayedCall(AMBIENT_LOOPS.noticeHold, render);
      if (reduced) return;
      scene.tweens.add({
        targets: prompt,
        x: centerX + NUDGE.distance,
        duration: DURATIONS.fast / 2,
        yoyo: true,
        repeat: NUDGE.repeat,
      });
    },
  };
}
