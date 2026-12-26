import { isDangerous } from '../../core/run/experience.js';
import { fillTemplate } from '../ui/format.js';
import { COLORS, DEPTHS, TEXT_STYLES } from '../ui/theme.js';
import { createHealthBar } from './healthBar.js';
import { createStatusIcons } from './statusIcons.js';

const ENEMY_TEAM = 'enemy';

function createLevelTag(scene, { team, template, gap, danger }) {
  const label = scene.add
    .text(0, 0, '', TEXT_STYLES.chip)
    .setOrigin(0.5, 1)
    .setDepth(DEPTHS.healthBars)
    .setVisible(false);
  let shown = { level: null, dangerous: false };

  function show(level, dangerous) {
    if (level === shown.level && dangerous === shown.dangerous) return;
    shown = { level, dangerous };
    label
      .setText(fillTemplate(template, { level }))
      .setColor(dangerous ? COLORS.dangerousLevel : COLORS.text);
  }

  return {
    hide: () => label.setVisible(false),
    update(actor, level, leaderLevel) {
      show(level, team === ENEMY_TEAM && isDangerous(level, leaderLevel, danger));
      const y = Math.max(label.height, Math.round(actor.headY() - gap));
      label.setPosition(Math.round(actor.x), y).setVisible(true);
    },
  };
}

export function createOverhead(scene, { balance, team, levelText, hasBar }) {
  const { statusIcon, healthBar, levelTag } = balance.feedback;
  const icons = createStatusIcons(scene, statusIcon);
  const bar = createHealthBar(scene, { config: healthBar, team });
  const tag = createLevelTag(scene, {
    team,
    template: levelText,
    gap: levelTag.gap,
    danger: { levelGap: balance.experience.dangerousLevelGap },
  });
  return {
    update(actor, combatant, leaderLevel) {
      icons.update(actor, combatant.statuses);
      if (hasBar) bar.update(actor, combatant.health);
      tag.update(actor, combatant.level, leaderLevel);
    },
    hide() {
      [icons, bar, tag].forEach((part) => part.hide());
    },
  };
}
