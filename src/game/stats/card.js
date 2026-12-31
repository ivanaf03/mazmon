import { createPanel } from '../ui/kit/panel.js';
import { TEXT_STYLES } from '../ui/theme.js';

export const CARD = Object.freeze({ width: 90, height: 64, gap: 4, columns: 5, top: 26, left: 7 });
const VALUE_OFFSET_Y = 30;
const LABEL_OFFSET_Y = 8;
const NOTE_OFFSET_Y = 50;
const VALUE_MARGIN = 8;

export function addCard(scene, card, { x, y, width = CARD.width }) {
  const centerX = x + width / 2;
  createPanel(scene, { x, y, width, height: CARD.height });
  scene.add.text(centerX, y + LABEL_OFFSET_Y, card.label, TEXT_STYLES.muted).setOrigin(0.5, 0);
  const value = scene.add.text(centerX, y + VALUE_OFFSET_Y, card.value, TEXT_STYLES.title);
  if (value.width > width - VALUE_MARGIN) value.setStyle(TEXT_STYLES.body);
  value.setOrigin(0.5);
  if (card.note)
    scene.add.text(centerX, y + NOTE_OFFSET_Y, card.note, TEXT_STYLES.muted).setOrigin(0.5);
}
