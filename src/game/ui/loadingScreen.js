import Phaser from 'phaser';
import { pickOne } from '../../core/random/pick.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { createBar } from './kit/bar.js';
import { createLantern } from './lantern.js';
import { AMBIENT_LOOPS, DURATIONS, FONT, LOGO, SPACING, TEXT_STYLES } from './theme.js';
import { centerOfArea, layoutOf } from './viewport.js';

const LAYOUT = { titleY: 92, lanternGap: 96, captionY: 150, barY: 166, tipY: 210 };
const BAR = { width: 200, height: 6 };
const TIP_WIDTH = 400;
const TIPS_CHANNEL = 'tips';
const FONT_EVENT = `${Phaser.Loader.Events.FILE_KEY_COMPLETE}font-${FONT.family}`;
const NEXT = 1;

function createTips(scene, tips) {
  const roll = createRandom(seedFromTime(Date.now())).channel(TIPS_CHANNEL);
  let index = tips.indexOf(pickOne(tips, roll));
  const label = scene.add
    .text(centerOfArea(layoutOf(scene)).x, LAYOUT.tipY, tips[index], {
      ...TEXT_STYLES.muted,
      align: 'center',
      wordWrap: { width: TIP_WIDTH },
      lineSpacing: SPACING.tiny,
    })
    .setOrigin(0.5, 0);
  const rotation = scene.time.addEvent({
    delay: AMBIENT_LOOPS.tipRotation,
    loop: true,
    callback: () => {
      index = (index + NEXT) % tips.length;
      label.setText(tips[index]);
    },
  });
  return { label, stop: () => rotation.remove() };
}

function addHeading(scene, { title, logo }) {
  const centerX = centerOfArea(layoutOf(scene)).x;
  if (logo) return scene.add.image(centerX, LAYOUT.titleY, LOGO.key).setScale(LOGO.scale);
  return scene.add.text(centerX, LAYOUT.titleY, title, TEXT_STYLES.display).setOrigin(0.5);
}

function addVersion(scene, version) {
  const { x, y, width, height } = layoutOf(scene);
  return scene.add
    .text(x + width - SPACING.small, y + height - SPACING.tiny, version, TEXT_STYLES.muted)
    .setOrigin(1, 1);
}

function buildView(scene, { title, logo, caption, tips, version }) {
  const centerX = centerOfArea(layoutOf(scene)).x;
  const heading = addHeading(scene, { title, logo });
  const texts = [
    scene.add.text(centerX, LAYOUT.captionY, caption, TEXT_STYLES.body).setOrigin(0.5),
  ];
  const lanterns = [
    ...createLantern(scene, { x: centerX - LAYOUT.lanternGap, y: LAYOUT.titleY }),
    ...createLantern(scene, {
      x: centerX + LAYOUT.lanternGap,
      y: LAYOUT.titleY,
      delay: AMBIENT_LOOPS.lanternFlicker / 2,
    }),
  ];
  const bar = createBar(scene, {
    x: centerX - BAR.width / 2,
    y: LAYOUT.barY,
    width: BAR.width,
    height: BAR.height,
  });
  const tipView = tips?.length ? createTips(scene, tips) : null;
  if (tipView) texts.push(tipView.label);
  if (version) texts.push(addVersion(scene, version));
  return {
    bar,
    refresh: () => texts.forEach((text) => text.updateText()),
    destroy() {
      tipView?.stop();
      [heading, ...texts, ...lanterns, ...bar.parts].forEach((part) => part.destroy());
    },
  };
}

export function showLoadingScreen(scene, content) {
  let view = null;
  let progress = 0;
  const grace = scene.time.delayedCall(DURATIONS.loadingGrace, () => {
    view = buildView(scene, content);
    view.bar.setValue(progress);
  });
  scene.load.on(Phaser.Loader.Events.PROGRESS, (value) => {
    progress = value;
    view?.bar.setValue(value, { animate: true });
  });
  scene.load.once(FONT_EVENT, () => view?.refresh());
  scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
    grace.remove();
    view?.destroy();
  });
}
