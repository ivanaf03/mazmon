import Phaser from 'phaser';
import { DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { centerOfArea, playAreaOf } from '../ui/viewport.js';
import { BANNER_DEPTH, openBanner } from './bossBanner.js';

const LETTERBOX_HEIGHT = 28;
const SLIDE_EASE = 'Cubic.easeOut';
const NO_REVEAL = () => {};

function slide(scene, { targets, offset, duration, onComplete }) {
  scene.tweens.add({ targets, y: `+=${offset}`, duration, ease: SLIDE_EASE, onComplete });
}

function openLetterbox(scene, hint) {
  const area = playAreaOf(scene);
  const { x: centerX } = centerOfArea(area);
  const half = LETTERBOX_HEIGHT / 2;
  const bar = (y) =>
    scene.add.rectangle(centerX, y, area.width, LETTERBOX_HEIGHT, FILLS.bossIntro.band);
  const top = bar(area.y - half);
  const bottom = bar(area.y + area.height + half);
  const label = scene.add.text(centerX, bottom.y, hint, TEXT_STYLES.muted).setOrigin(0.5);
  const parts = [top, bottom, label].map((part) => part.setDepth(BANNER_DEPTH));
  slide(scene, { targets: top, offset: LETTERBOX_HEIGHT, duration: DURATIONS.slow });
  slide(scene, { targets: [bottom, label], offset: -LETTERBOX_HEIGHT, duration: DURATIONS.slow });
  return {
    close(onClosed) {
      scene.tweens.killTweensOf(parts);
      slide(scene, { targets: top, offset: -LETTERBOX_HEIGHT, duration: DURATIONS.medium });
      slide(scene, {
        targets: [bottom, label],
        offset: LETTERBOX_HEIGHT,
        duration: DURATIONS.medium,
        onComplete: () => {
          parts.forEach((part) => part.destroy());
          onClosed();
        },
      });
    },
  };
}

export function playBossIntro(scene, config) {
  const { banner: bannerConfig, hint, durationMs, onReveal = NO_REVEAL, onDone } = config;
  const letterbox = openLetterbox(scene, hint);
  const keyboard = scene.input.keyboard;
  let banner = null;
  let finished = false;

  function reveal() {
    if (banner) return;
    banner = openBanner(scene, bannerConfig);
    onReveal();
  }

  function stopListening() {
    keyboard.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, finish);
    scene.input.off(Phaser.Input.Events.POINTER_DOWN, finish);
  }

  function finish() {
    if (finished) return;
    finished = true;
    stopListening();
    timer.remove();
    revealTimer.remove();
    reveal();
    banner.close();
    letterbox.close(onDone);
  }

  const revealTimer = scene.time.delayedCall(DURATIONS.slow, reveal);
  const timer = scene.time.delayedCall(durationMs, finish);
  keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, finish);
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, finish);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
}
