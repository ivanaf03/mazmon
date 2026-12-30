import Phaser from 'phaser';
import {
  COLORS,
  DEPTHS,
  DURATIONS,
  HUD_STRIP,
  SPACING,
  SPEECH_BUBBLE,
  TEXT_STYLES,
} from './theme.js';
import { playAreaOf } from './viewport.js';

const HEAD_GAP = 14;
const TAIL = { width: 8, height: 6 };
const PADDING = { x: 5, y: 1 };
const RADIUS = 4;
const OUTLINE = 1;
const TEXT_OFFSET_Y = -1;
const WORD_WRAP = { width: 112, useAdvancedWrap: true };
const POP_EASE = 'Back.easeOut';
const { Clamp } = Phaser.Math;

function drawTail(tail) {
  const { width, height } = TAIL;
  const half = width / 2;
  tail
    .fillStyle(SPEECH_BUBBLE.outline)
    .fillTriangle(-half - OUTLINE, -height, half + OUTLINE, -height, 0, 0)
    .fillStyle(SPEECH_BUBBLE.fill)
    .fillTriangle(-half, -height - OUTLINE, half, -height - OUTLINE, 0, -OUTLINE * 2);
}

function drawPlate(plate, { width, height }) {
  const outer = { width: width + OUTLINE * 2, height: height + OUTLINE * 2 };
  plate
    .clear()
    .fillStyle(SPEECH_BUBBLE.outline)
    .fillRoundedRect(-outer.width / 2, -outer.height / 2, outer.width, outer.height, RADIUS)
    .fillStyle(SPEECH_BUBBLE.fill)
    .fillRoundedRect(-width / 2, -height / 2, width, height, RADIUS - OUTLINE);
}

export function createSpeechBubble(scene, actor) {
  const area = playAreaOf(scene);
  const plate = scene.add.graphics();
  const tail = scene.add.graphics();
  const label = scene.add
    .text(0, 0, '', { ...TEXT_STYLES.ink, align: 'center', wordWrap: WORD_WRAP })
    .setOrigin(0.5)
    .setStroke(COLORS.ink, 0);
  const bubble = scene.add
    .container(0, 0, [plate, tail, label])
    .setDepth(DEPTHS.speech)
    .setVisible(false);
  let size = { width: 0, height: 0 };
  let timer = null;

  drawTail(tail);

  function placeBody(isAbove) {
    const reach = (size.width - TAIL.width) / 2 - RADIUS;
    const half = size.width / 2 + SPACING.small;
    const centerX = Clamp(bubble.x, area.x + half, area.x + area.width - half);
    const x = Math.round(Clamp(centerX - bubble.x, -reach, reach));
    const side = isAbove ? -1 : 1;
    const y = side * Math.round(TAIL.height + size.height / 2);
    tail.setScale(1, -side);
    plate.setPosition(x, y);
    label.setPosition(x, y + TEXT_OFFSET_Y);
  }

  function follow() {
    if (!bubble.visible || !actor.visible) return;
    const top = actor.headY() - HEAD_GAP;
    const isAbove = top - TAIL.height - size.height >= area.y + HUD_STRIP.height;
    bubble.setPosition(
      Math.round(actor.x),
      Math.round(isAbove ? top : actor.feetY() + SPACING.medium),
    );
    placeBody(isAbove);
  }

  function hide() {
    timer?.remove();
    scene.tweens.killTweensOf(bubble);
    bubble.setVisible(false);
  }

  function fadeOut() {
    scene.tweens.add({
      targets: bubble,
      alpha: 0,
      duration: DURATIONS.fast,
      onComplete: hide,
    });
  }

  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow),
  );

  return {
    say(line, holdMs) {
      hide();
      label.setText(line);
      size = { width: label.width + PADDING.x * 2, height: label.height + PADDING.y * 2 };
      drawPlate(plate, size);
      bubble.setAlpha(1).setVisible(true);
      follow();
      scene.tweens.add({
        targets: bubble,
        scale: { from: 0, to: 1 },
        duration: DURATIONS.fast,
        ease: POP_EASE,
      });
      timer = scene.time.delayedCall(holdMs, fadeOut);
    },
    hide,
  };
}
