import {
  AMBIENT_LOOPS,
  COLORS,
  DEPTHS,
  DURATIONS,
  FONT_SIZES,
  SPACING,
  TEXT_STYLES,
} from '../ui/theme.js';
import { layoutOf } from '../ui/viewport.js';
import { SPEECH_BAR_HEIGHT } from './frame.js';
import { stageCenter } from './slash.js';

const LINE_BREAK = '\n';
const MARGIN_X = 28;
const HINT_OFFSET_Y = 10;
const HEADING = { xRatio: 0.5, startOffset: 80, nameOffsetY: -18, momentOffsetY: 24 };
const NAME_STYLE = { ...TEXT_STYLES.display, stroke: COLORS.outline, strokeThickness: 6 };
const MOMENT_STYLE = { ...TEXT_STYLES.title, stroke: COLORS.outline, strokeThickness: 4 };
const HEADING_EASE = 'Back.easeOut';
const HINT_DIM_ALPHA = 0.3;

function createHeading(scene, { name, moment }) {
  const { width } = layoutOf(scene);
  const { y } = stageCenter(scene);
  const x = width * HEADING.xRatio;
  const labels = [
    scene.add.text(x, y + HEADING.nameOffsetY, name, NAME_STYLE),
    scene.add.text(x, y + HEADING.momentOffsetY, moment, MOMENT_STYLE),
  ].map((label) => label.setOrigin(0, 0.5).setAlpha(0).setDepth(DEPTHS.interface));
  const [nameLabel] = labels;
  if (nameLabel.width > width - x) nameLabel.setFontSize(FONT_SIZES.title);
  scene.tweens.add({
    targets: labels,
    x: { from: x + HEADING.startOffset, to: x },
    alpha: 1,
    delay: scene.tweens.stagger(DURATIONS.fast),
    duration: DURATIONS.medium,
    ease: HEADING_EASE,
  });
  return labels;
}

function createHint(scene, hint) {
  const { width, height } = layoutOf(scene);
  const label = scene.add
    .text(width / 2, height - HINT_OFFSET_Y, hint, TEXT_STYLES.muted)
    .setOrigin(0.5)
    .setDepth(DEPTHS.interface)
    .setVisible(false);
  scene.tweens.add({
    targets: label,
    alpha: HINT_DIM_ALPHA,
    duration: AMBIENT_LOOPS.mapPulse,
    yoyo: true,
    repeat: -1,
  });
  return label;
}

export function createSpeechBox(scene, { name, moment, line, hint, perCharacterMs }) {
  const { width, height } = layoutOf(scene);
  const heading = createHeading(scene, { name, moment });
  const speech = scene.add
    .text(MARGIN_X, height - SPEECH_BAR_HEIGHT + SPACING.medium, '', {
      ...TEXT_STYLES.title,
      wordWrap: { width: width - 2 * MARGIN_X },
    })
    .setDepth(DEPTHS.interface);
  const hintLabel = createHint(scene, hint);
  const wrapped = speech.getWrappedText(line).join(LINE_BREAK);
  let shown = 0;
  let typing = null;

  function showUpTo(count) {
    shown = count;
    speech.setText(wrapped.slice(0, shown));
    if (shown === wrapped.length) hintLabel.setVisible(true);
  }

  return {
    start() {
      typing = scene.time.addEvent({
        delay: perCharacterMs,
        repeat: wrapped.length - 1,
        callback: () => showUpTo(shown + 1),
      });
    },
    isComplete: () => shown === wrapped.length,
    complete() {
      typing?.remove();
      showUpTo(wrapped.length);
    },
    close() {
      typing?.remove();
      [...heading, speech, hintLabel].forEach((label) => label.destroy());
    },
  };
}
