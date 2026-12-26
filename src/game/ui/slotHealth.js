import { fillTemplate } from './format.js';
import { usesReducedEffects } from './reducedEffects.js';
import { COLORS, DURATIONS, FILLS, HEALTH_LEVELS, TEXT_STYLES } from './theme.js';

const BAR = { width: 64, height: 3 };
const TRAIL_EASE = 'Cubic.easeOut';
const ALARM_ALPHA = 0.3;
const FULL = 1;

function levelOf(ratio) {
  if (ratio <= HEALTH_LEVELS.danger) return 'danger';
  return ratio <= HEALTH_LEVELS.warning ? 'warning' : 'good';
}

export function createSlotHealth(scene, { x, textY, barY, template }) {
  const label = scene.add.text(x, textY, '', TEXT_STYLES.body);
  const layer = (color) => scene.add.rectangle(x, barY, BAR.width, BAR.height, color).setOrigin(0);
  const track = layer(FILLS.barTrack);
  const trail = layer(FILLS.health.trail);
  const bar = layer(FILLS.health.good);
  const parts = [label, track, trail, bar];
  let shownRatio = FULL;
  let alarmed = false;

  function moveTrail(ratio, isSameCreature) {
    const isLoss = isSameCreature && ratio < shownRatio;
    if (ratio === shownRatio && isSameCreature) return;
    scene.tweens.killTweensOf(trail);
    shownRatio = ratio;
    if (!isLoss) {
      trail.setScale(ratio, 1);
      return;
    }
    scene.tweens.add({
      targets: trail,
      scaleX: ratio,
      delay: DURATIONS.medium,
      duration: DURATIONS.slow,
      ease: TRAIL_EASE,
    });
  }

  function setAlarm(next) {
    if (next === alarmed) return;
    alarmed = next;
    scene.tweens.killTweensOf([label, bar]);
    [label, bar].forEach((part) => part.setAlpha(FULL));
    if (!next) return;
    scene.tweens.add({
      targets: [label, bar],
      alpha: ALARM_ALPHA,
      duration: DURATIONS.slow,
      yoyo: true,
      repeat: -1,
    });
  }

  function show(member, { isLeader, isSameCreature }) {
    const ratio = member.max > 0 ? member.current / member.max : 0;
    const level = levelOf(ratio);
    const isInDanger = level === 'danger' && !member.defeated;
    label.setText(fillTemplate(template, member)).setColor(COLORS.text);
    if (isInDanger) label.setColor(COLORS.danger);
    bar.setScale(ratio, 1).setFillStyle(FILLS.health[level]);
    moveTrail(ratio, isSameCreature);
    setAlarm(isLeader && isInDanger && !usesReducedEffects(scene));
    if (!member.defeated) {
      if (!alarmed) label.setAlpha(FULL);
      return;
    }
    label.setColor(COLORS.muted).setAlpha(FILLS.team.defeated.alpha);
  }

  function setVisible(visible) {
    parts.forEach((part) => part.setVisible(visible));
  }

  return { show, setVisible };
}
