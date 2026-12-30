import { fitText } from '../ui/fitText.js';
import { drawPanel } from '../ui/kit/panel.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { drawAvatar } from './avatar.js';
import { createStatusLine } from './statusLine.js';

const AVATAR = { size: 44, pixel: 5 };
const LINES = { name: 12, detail: 28, status: 44 };

export const PROFILE_HEIGHT = AVATAR.size + SPACING.medium + SPACING.small;

export function createProfileCard(scene, { x, y, width }) {
  const inset = (PROFILE_HEIGHT - AVATAR.size) / 2;
  const textX = x + inset + AVATAR.size + SPACING.large;
  const textWidth = x + width - SPACING.medium - textX;
  const card = scene.add.graphics();
  const addLine = (lineY, style) => scene.add.text(textX, y + lineY, '', style).setOrigin(0, 0.5);
  const name = addLine(LINES.name, TEXT_STYLES.accent);
  const detail = addLine(LINES.detail, TEXT_STYLES.body);
  const statusLine = createStatusLine(scene, {
    x: textX,
    y: y + LINES.status,
    width: textWidth,
  });

  return {
    show(profile) {
      const { status } = profile;
      drawPanel(card.clear(), { x, y, width, height: PROFILE_HEIGHT }, FILLS.raised);
      drawAvatar(card, { x: x + inset, y: y + inset, ...AVATAR, status });
      fitText(name, profile.name, textWidth);
      fitText(detail, profile.detail, textWidth);
      statusLine.show({ status, message: profile.message });
    },
    showStatus: statusLine.show,
  };
}
