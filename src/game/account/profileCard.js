import { fitText } from '../ui/fitText.js';
import { createPanel } from '../ui/kit/panel.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { drawAvatar } from './avatar.js';
import { createStatusLine } from './statusLine.js';

const AVATAR = { size: 44, pixel: 5 };
const LINES = { name: 12, detail: 28, status: 44 };

export const PROFILE_HEIGHT = AVATAR.size + SPACING.medium + SPACING.small;

export function createProfileCard(scene, { x, y, width }) {
  const inset = (PROFILE_HEIGHT - AVATAR.size) / 2;
  const textX = x + inset + AVATAR.size + SPACING.large;
  const textWidth = x + width - SPACING.medium - textX;
  createPanel(scene, { x, y, width, height: PROFILE_HEIGHT }, { isRaised: true });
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
      drawAvatar(card.clear(), { x: x + inset, y: y + inset, ...AVATAR, status });
      fitText(name, profile.name, textWidth);
      fitText(detail, profile.detail, textWidth);
      statusLine.show({ status, message: profile.message });
    },
    showStatus: statusLine.show,
  };
}
