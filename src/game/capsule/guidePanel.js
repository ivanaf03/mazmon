import { PULL_STEPS } from '../../core/meta/pullFlow.js';
import { capsuleKey } from './capsuleAssets.js';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { CAPSULE_TEXTURES, HELP_ICONS } from './machineGeometry.js';
import { fillTemplate } from '../ui/format.js';
import { BUTTON_VARIANTS, createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const ROWS = { coins: 6, divider: 24, firstStage: 30, stage: 44, stageHeight: 40 };
const COIN_ICON_WIDTH = 12;
const STAGE = { inset: 4, iconX: 14, textX: 25 };
const STAGES = [
  { id: 'coin', icon: 'coin', steps: [PULL_STEPS.idle, PULL_STEPS.coin] },
  { id: 'crank', icon: 'crank', steps: [PULL_STEPS.ready, PULL_STEPS.crank] },
  {
    id: 'prize',
    icon: 'lantern',
    steps: [PULL_STEPS.drop, PULL_STEPS.pulse, PULL_STEPS.open, PULL_STEPS.reveal],
  },
];
const DONE_ICON = HELP_ICONS.indexOf('done');

function createStage(scene, { icon, label, top }) {
  const area = CAPSULE_LAYOUT.left;
  const left = area.x + STAGE.inset;
  const width = area.width - STAGE.inset * 2;
  const middle = top + ROWS.stageHeight / 2;
  const box = scene.add.rectangle(left, top, width, ROWS.stageHeight).setOrigin(0);
  const image = scene.add.image(left + STAGE.iconX, middle, capsuleKey(CAPSULE_TEXTURES.helpIcons));
  const text = scene.add
    .text(left + STAGE.textX, middle, label, {
      ...TEXT_STYLES.body,
      wordWrap: { width: width - STAGE.textX },
    })
    .setOrigin(0, 0.5);
  return {
    render({ isCurrent, isDone }) {
      box.setFillStyle(isCurrent ? FILLS.raised : FILLS.panel);
      box.setStrokeStyle(1, isCurrent ? FILLS.focus : FILLS.border);
      image.setFrame(isDone ? DONE_ICON : HELP_ICONS.indexOf(icon));
      text.setColor(isCurrent ? COLORS.highlight : COLORS.muted);
    },
  };
}

function createCoinCounter(scene, text) {
  const area = CAPSULE_LAYOUT.left;
  const left = area.x + SPACING.medium;
  const y = area.y + ROWS.coins;
  scene.add.image(left, y + SPACING.small, capsuleKey('coin')).setOrigin(0);
  const label = scene.add.text(left + COIN_ICON_WIDTH, y, '', TEXT_STYLES.accent);
  scene.add
    .rectangle(left, area.y + ROWS.divider, area.width - SPACING.medium * 2, 1, FILLS.divider)
    .setOrigin(0);
  return (count) => label.setText(fillTemplate(text.capsule.coins, { coins: count }));
}

export function createGuidePanel(scene, { text, labels, onHelp }) {
  const area = CAPSULE_LAYOUT.left;
  createPanel(scene, area);
  const setCoins = createCoinCounter(scene, text);
  const stages = STAGES.map(({ id, icon }, index) =>
    createStage(scene, {
      icon,
      label: labels[id],
      top: area.y + ROWS.firstStage + index * ROWS.stage,
    }),
  );
  createButton(scene, {
    x: area.x + area.width / 2,
    y: area.y + CAPSULE_LAYOUT.panelButtonY,
    label: text.capsule.help,
    variant: BUTTON_VARIANTS.plain,
    onPress: onHelp,
  });
  return {
    setCoins,
    showStep(step) {
      const current = STAGES.findIndex(({ steps }) => steps.includes(step));
      stages.forEach((stage, index) =>
        stage.render({ isCurrent: index === current, isDone: index < current }),
      );
    },
  };
}
