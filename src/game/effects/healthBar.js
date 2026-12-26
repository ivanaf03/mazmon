import { DEPTHS, FEEDBACK_COLORS } from '../ui/theme.js';

const BAR_DEPTH = DEPTHS.healthBars;

export function createHealthBar(scene, { config, team }) {
  const { width, height } = config;
  const { track: trackColor, ...colors } = FEEDBACK_COLORS.healthBar;
  const track = scene.add
    .rectangle(0, 0, width, height, trackColor)
    .setOrigin(0)
    .setDepth(BAR_DEPTH);
  const fill = scene.add
    .rectangle(0, 0, width, height, colors[team])
    .setOrigin(0)
    .setDepth(BAR_DEPTH);

  function hide() {
    track.setVisible(false);
    fill.setVisible(false);
  }

  function update(actor, health) {
    const x = Math.round(actor.x - width / 2);
    const y = Math.round(actor.headY() - config.gap);
    const ratio = health.max > 0 ? health.current / health.max : 0;
    track.setPosition(x, y).setVisible(true);
    fill
      .setPosition(x, y)
      .setScale(ratio, 1)
      .setVisible(ratio > 0);
  }

  hide();
  return { update, hide };
}
