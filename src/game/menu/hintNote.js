import { KIT_TEXTURE } from '../assets/kitArt.js';
import { shrinkText } from '../ui/fitText.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';

const EDGE = 5;

export function createHintNote(scene, { x, y, width, height }) {
  const paper = scene.add
    .nineslice(x, y, KIT_TEXTURE, 'paper', width, height, EDGE, EDGE, EDGE, EDGE, true, true)
    .setOrigin(0);
  const inner = { width: width - SPACING.medium * 2, height: height - SPACING.tiny * 2 };
  const label = scene.add
    .text(x + width / 2, y + height / 2, '', {
      ...TEXT_STYLES.ink,
      align: 'center',
      wordWrap: { width: inner.width },
      lineSpacing: -SPACING.tiny,
    })
    .setOrigin(0.5);

  function hide() {
    paper.setVisible(false);
    label.setVisible(false);
  }

  function show(message) {
    if (!message) return hide();
    paper.setVisible(true);
    shrinkText(label.setText(message).setVisible(true), inner, TEXT_STYLES.ink.fontSize);
  }

  return { show, hide };
}
