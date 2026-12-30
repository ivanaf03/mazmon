import { ACCOUNT_STATUS } from '../../platform/account.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from '../ui/pixelIcons.js';
import { FILLS } from '../ui/theme.js';

const BORDER_WIDTH = 1;
const OUTSIDE = [ACCOUNT_STATUS.guest, ACCOUNT_STATUS.expired];

export function drawAvatar(graphics, { x, y, size, pixel, status }) {
  const inset = (size - PIXEL_ICON_SIZE * pixel) / 2;
  const isOutside = OUTSIDE.includes(status);
  graphics.fillStyle(FILLS.field).fillRect(x, y, size, size);
  graphics
    .lineStyle(BORDER_WIDTH, isOutside ? FILLS.border : FILLS.frame)
    .strokeRect(x, y, size, size);
  drawPixelIcon(graphics, 'person', {
    x: x + inset,
    y: y + inset,
    pixel,
    color: isOutside ? FILLS.frame : FILLS.accent,
  });
}
