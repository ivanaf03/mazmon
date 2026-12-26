import { DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { centerOfArea, playAreaOf } from '../ui/viewport.js';

export const BANNER_PLACES = Object.freeze({ middle: 'middle', top: 'top' });
const TOP_GAP = 28;
const LAYOUT = { bandHeight: 64, accentHeight: 2, titleOffsetY: -8, subtitleOffsetY: 18 };
export const BANNER_DEPTH = 1300;
const BAND_ALPHA = 0.85;
const OPEN_EASE = 'Back.easeOut';
const TITLE_PUNCH_SCALE = 1.8;

function centerFor(place, area) {
  const center = centerOfArea(area);
  if (place === BANNER_PLACES.middle) return center;
  return { x: center.x, y: area.y + TOP_GAP + LAYOUT.bandHeight / 2 };
}

function bannerFrame(scene, { center, width, subtitle, accent }) {
  const { x: centerX, y: centerY } = center;
  const accentY = LAYOUT.bandHeight / 2;
  return [
    scene.add.rectangle(
      centerX,
      centerY,
      width,
      LAYOUT.bandHeight,
      FILLS.bossIntro.band,
      BAND_ALPHA,
    ),
    scene.add.rectangle(centerX, centerY - accentY, width, LAYOUT.accentHeight, accent),
    scene.add.rectangle(centerX, centerY + accentY, width, LAYOUT.accentHeight, accent),
    scene.add
      .text(centerX, centerY + LAYOUT.subtitleOffsetY, subtitle, TEXT_STYLES.muted)
      .setOrigin(0.5),
  ];
}

function punchIn(scene, heading) {
  scene.tweens.add({
    targets: heading,
    scale: { from: TITLE_PUNCH_SCALE, to: 1 },
    alpha: { from: 0, to: 1 },
    delay: DURATIONS.fast,
    duration: DURATIONS.medium,
    ease: OPEN_EASE,
  });
}

export function openBanner(scene, banner) {
  const { title, subtitle, accent, titleStyle = TEXT_STYLES.title } = banner;
  const area = playAreaOf(scene);
  const center = centerFor(banner.place ?? BANNER_PLACES.middle, area);
  const frame = bannerFrame(scene, { center, width: area.width, subtitle, accent });
  const heading = scene.add
    .text(center.x, center.y + LAYOUT.titleOffsetY, title, titleStyle)
    .setOrigin(0.5)
    .setAlpha(0);
  const parts = [...frame, heading].map((part) => part.setDepth(BANNER_DEPTH));
  scene.tweens.add({
    targets: frame,
    scaleY: { from: 0, to: 1 },
    duration: DURATIONS.medium,
    ease: OPEN_EASE,
  });
  punchIn(scene, heading);
  return {
    close() {
      scene.tweens.killTweensOf(parts);
      scene.tweens.add({
        targets: parts,
        alpha: 0,
        duration: DURATIONS.medium,
        onComplete: () => parts.forEach((part) => part.destroy()),
      });
    },
  };
}
