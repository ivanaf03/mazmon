import Phaser from 'phaser';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { toWorld } from './machineView.js';
import { shakeCamera } from '../effects/cameraEffects.js';
import { fillTemplate } from '../ui/format.js';
import { DURATIONS, FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const RING = { radius: 10, gapMs: 120 };
const BADGE = { depth: 50, borderWidth: 1, padding: SPACING.small, rise: SPACING.small };

function colorString(color) {
  return Phaser.Display.Color.IntegerToColor(color).rgba;
}

export function createRarityBadge(scene, { label, color }) {
  const text = scene.add
    .text(VIEW.width / 2, CAPSULE_LAYOUT.rarityLabelY, label, {
      ...TEXT_STYLES.body,
      color: colorString(color),
    })
    .setOrigin(0.5);
  const box = scene.add
    .rectangle(
      text.x,
      text.y,
      text.width + BADGE.padding * 2,
      text.height + BADGE.padding,
      FILLS.panel,
    )
    .setStrokeStyle(BADGE.borderWidth, color);
  const parts = [box, text].map((part, layer) => part.setDepth(BADGE.depth + layer).setAlpha(0));
  scene.tweens.add({
    targets: parts,
    alpha: 1,
    y: `-=${BADGE.rise}`,
    duration: DURATIONS.medium,
    ease: 'Sine.easeOut',
  });
  return { destroy: () => parts.forEach((part) => part.destroy()) };
}

function ringOut(context, origin) {
  const { effects, tracker, pull } = context;
  for (let ring = 0; ring < pull.rule.rings; ring += 1) {
    tracker.delay(ring * RING.gapMs, () =>
      effects.flash(origin, { color: pull.color, radius: RING.radius * (ring + 1) }),
    );
  }
}

export function playRarityEffects(context) {
  const { scene, view, effects, pull, reduced } = context;
  const origin = toWorld(view, view.tray.light);
  effects.burst(origin, { color: pull.color, count: pull.rule.sparks });
  if (reduced) return;
  ringOut(context, origin);
  if (pull.rule.shake > 0) shakeCamera(scene, DURATIONS.medium, pull.rule.shake);
}

export function rarityLabel(text, rarity) {
  return fillTemplate(text.capsule.rarity, { rarity: text.rarities[rarity] });
}
