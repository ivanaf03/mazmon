import { fillTemplate, formatDuration } from './format.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from './pixelIcons.js';
import { FILLS, HUD_STRIP, SPACING, TEXT_STYLES } from './theme.js';
import { SCREEN } from './viewport.js';

const RIGHT = SCREEN.width - SPACING.small;
const MIDDLE_RIGHT = [1, 0.5];

export function createStatusStrip(scene, { text }) {
  const addLabel = (style) =>
    scene.add.text(RIGHT, HUD_STRIP.textY, '', style).setOrigin(...MIDDLE_RIGHT);
  const time = addLabel(TEXT_STYLES.body);
  const waves = addLabel(TEXT_STYLES.accent);
  const icon = scene.add.graphics();
  drawPixelIcon(icon, 'clock', { x: 0, y: 1, color: FILLS.warmLight.core });

  function placeBesideTime() {
    icon.setX(Math.round(RIGHT - time.width - SPACING.small - PIXEL_ICON_SIZE));
    waves.setX(icon.x - SPACING.large);
  }

  return {
    showTime(elapsedMs) {
      const shown = formatDuration(elapsedMs);
      if (shown === time.text) return;
      time.setText(shown);
      placeBesideTime();
    },
    showWaves(view) {
      if (!view) {
        waves.setText('');
        return;
      }
      waves.setText(fillTemplate(view.total > 1 ? text.waves : text.enemies, view));
    },
  };
}
