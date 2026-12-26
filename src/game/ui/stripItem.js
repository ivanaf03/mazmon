import { usesReducedEffects } from './reducedEffects.js';
import { COLORS, DURATIONS, FLOOR_STRIP, SPACING, TEXT_STYLES } from './theme.js';

export function createStripItem(scene, { y, badge = null }) {
  const label = scene.add.text(0, y, '', TEXT_STYLES.body).setOrigin(0, 0.5);

  return {
    parts: badge ? [badge.view, label] : [label],
    setText: (value) => label.setText(value),
    placeBefore(right) {
      const left = Math.round(right - label.width);
      label.setX(left);
      if (!badge) return left;
      const badgeLeft = left - SPACING.small - badge.width;
      badge.view.setX(badgeLeft);
      return badgeLeft;
    },
    celebrate() {
      scene.tweens.killTweensOf(label);
      label.setAlpha(1).setColor(COLORS.success);
      scene.tweens.add({
        targets: label,
        alpha: { from: usesReducedEffects(scene) ? 1 : FLOOR_STRIP.blinkAlpha, to: 1 },
        duration: DURATIONS.medium,
        repeat: FLOOR_STRIP.blinkRepeat,
        onComplete: () => label.setColor(COLORS.text),
      });
    },
  };
}
