import { DEPTHS, FEEDBACK_COLORS, TEXT_STYLES } from '../ui/theme.js';

const NUMBER_DEPTH = DEPTHS.numbers;
const PLAYER_TEAM = 'player';
const RISE_EASE = 'Cubic.easeOut';

function createLabel(scene) {
  return scene.add
    .text(0, 0, '', TEXT_STYLES.chip)
    .setOrigin(0.5, 1)
    .setDepth(NUMBER_DEPTH)
    .setActive(false)
    .setVisible(false);
}

export function createDamageNumbers(scene, config) {
  const { poolSize } = config;
  const colors = FEEDBACK_COLORS.numbers;
  const pool = scene.add.group({ maxSize: poolSize });
  for (let index = 0; index < poolSize; index += 1) pool.add(createLabel(scene));

  function colorFor({ target, critical, matchup }) {
    if (target.team === PLAYER_TEAM) return colors.taken;
    if (critical) return colors.critical;
    return colors[matchup] ?? colors.neutral;
  }

  function show(hurt) {
    const label = pool.getFirstDead(false);
    if (!label) return;
    const { actor } = hurt.target;
    label
      .setText(String(hurt.amount))
      .setColor(colorFor(hurt))
      .setPosition(actor.x, actor.y - config.offsetY)
      .setAlpha(1)
      .setActive(true)
      .setVisible(true);
    scene.tweens.add({
      targets: label,
      y: label.y - config.riseY,
      alpha: 0,
      duration: config.durationMs,
      ease: RISE_EASE,
      onComplete: () => label.setActive(false).setVisible(false),
    });
  }

  return { show };
}
