import { DURATIONS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { VIEW } from '../viewport.js';

const TOOLTIP_DEPTH = 3000;
const MAX_WIDTH = 120;
const BORDER_WIDTH = 1;

export function createTooltip(scene) {
  const padding = SPACING.small;
  const label = scene.add
    .text(0, 0, '', { ...TEXT_STYLES.muted, wordWrap: { width: MAX_WIDTH } })
    .setDepth(TOOLTIP_DEPTH + 1);
  const box = scene.add
    .rectangle(0, 0, 1, 1, FILLS.panel)
    .setOrigin(0)
    .setStrokeStyle(BORDER_WIDTH, FILLS.frame)
    .setDepth(TOOLTIP_DEPTH);
  let pending = null;

  function place(bounds) {
    const width = label.width + padding * 2;
    const height = label.height + padding * 2;
    const besideX = bounds.right + SPACING.section;
    const fitsBeside = besideX + width <= VIEW.width - padding;
    const x = fitsBeside ? besideX : Math.min(bounds.x, VIEW.width - width - padding);
    const y = fitsBeside
      ? Math.min(bounds.y, VIEW.height - height - padding)
      : Math.min(bounds.bottom + SPACING.small, VIEW.height - height - padding);
    box.setPosition(x, y).setSize(width, height);
    label.setPosition(x + padding, y + padding);
  }

  function setVisible(visible) {
    box.setVisible(visible);
    label.setVisible(visible);
  }

  function hide() {
    pending?.remove();
    pending = null;
    setVisible(false);
  }

  function show(message, bounds) {
    hide();
    if (!message) return;
    pending = scene.time.delayedCall(DURATIONS.tooltipDelay, () => {
      label.setText(message);
      place(bounds);
      setVisible(true);
    });
  }

  hide();
  return { show, hide };
}
