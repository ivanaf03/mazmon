import Phaser from 'phaser';
import { FILLS, SIDE_PANEL_WIDTH, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = { bandHeight: 64, accentHeight: 2, titleOffsetY: -8, hintOffsetY: 18, depth: 1300 };
const OPEN_MS = 180;
const CLOSE_MS = 160;
const BAND_ALPHA = 0.85;
const OPEN_EASE = 'Back.easeOut';

function introParts(scene, { title, hint }) {
  const centerX = SIDE_PANEL_WIDTH + (VIEW.width - SIDE_PANEL_WIDTH) / 2;
  const centerY = VIEW.height / 2;
  const width = VIEW.width - SIDE_PANEL_WIDTH;
  const { bandHeight, accentHeight, titleOffsetY, hintOffsetY, depth } = LAYOUT;
  const accentY = bandHeight / 2;
  return [
    scene.add.rectangle(centerX, centerY, width, bandHeight, FILLS.bossIntro.band, BAND_ALPHA),
    scene.add.rectangle(centerX, centerY - accentY, width, accentHeight, FILLS.bossIntro.accent),
    scene.add.rectangle(centerX, centerY + accentY, width, accentHeight, FILLS.bossIntro.accent),
    scene.add.text(centerX, centerY + titleOffsetY, title, TEXT_STYLES.title).setOrigin(0.5),
    scene.add.text(centerX, centerY + hintOffsetY, hint, TEXT_STYLES.muted).setOrigin(0.5),
  ].map((part) => part.setDepth(depth).setScrollFactor(0));
}

export function playBossIntro(scene, { title, hint, durationMs, onDone }) {
  const parts = introParts(scene, { title, hint });
  const keyboard = scene.input.keyboard;
  let finished = false;

  function stopListening() {
    keyboard.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, finish);
    scene.input.off(Phaser.Input.Events.POINTER_DOWN, finish);
  }

  function finish() {
    if (finished) return;
    finished = true;
    stopListening();
    timer.remove();
    scene.tweens.add({
      targets: parts,
      alpha: 0,
      duration: CLOSE_MS,
      onComplete: () => parts.forEach((part) => part.destroy()),
    });
    onDone();
  }

  scene.tweens.add({
    targets: parts,
    scaleY: { from: 0, to: 1 },
    duration: OPEN_MS,
    ease: OPEN_EASE,
  });
  const timer = scene.time.delayedCall(durationMs, finish);
  keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, finish);
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, finish);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
}
