import { capsuleKey } from './capsuleAssets.js';
import { CAPSULE_TEXTURES, HELP_POINTS } from './machineGeometry.js';
import { hasSeenHint, markHintSeen } from '../run/firstRunHints.js';
import { createButton } from '../ui/kit/button.js';
import { addDim, centeredArea } from '../ui/kit/overlay.js';
import { createPanel } from '../ui/kit/panel.js';
import { DURATIONS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const PANEL = { width: 330, height: 250, depth: 3000 };
const ROWS = { title: 6, first: 28, height: 39, close: 233 };
const ICON_X = 20;
const TEXT_X = 38;

function addPoint(scene, { area, index, label }) {
  const y = area.y + ROWS.first + index * ROWS.height;
  return [
    scene.add
      .image(area.x + ICON_X, y + SPACING.small, capsuleKey(CAPSULE_TEXTURES.helpIcons), index)
      .setOrigin(0.5, 0),
    scene.add.text(area.x + TEXT_X, y, label, {
      ...TEXT_STYLES.body,
      wordWrap: { width: area.width - TEXT_X - SPACING.medium },
    }),
  ];
}

export function openHelpPanel(scene, { text, points, onClose }) {
  const area = centeredArea(PANEL.width, PANEL.height);
  const title = scene.add
    .text(
      area.x + area.width / 2,
      area.y + ROWS.title,
      text.capsule.helpPanel.title,
      TEXT_STYLES.accent,
    )
    .setOrigin(0.5, 0);
  const rows = HELP_POINTS.flatMap((icon, index) =>
    addPoint(scene, { area, index, label: points[icon] }),
  );
  const button = createButton(scene, {
    x: area.x + area.width / 2,
    y: area.y + ROWS.close,
    label: text.capsule.helpPanel.close,
    onPress: () => close(),
  });
  button.setFocused(true);
  const container = scene.add
    .container(0, 0, [
      addDim(scene).setInteractive(),
      createPanel(scene, area),
      title,
      ...rows,
      ...button.parts,
    ])
    .setDepth(PANEL.depth)
    .setAlpha(0);
  scene.tweens.add({ targets: container, alpha: 1, duration: DURATIONS.medium });

  function close() {
    if (!container.active) return;
    container.destroy();
    onClose();
  }

  return { close, confirm: () => button.press() };
}

const HELP_HINT = 'capsuleGuide';

export function createHelpControl(scene, { text, points, saves }) {
  let panel = null;

  function toggle() {
    if (panel) {
      panel.close();
      return;
    }
    panel = openHelpPanel(scene, {
      text,
      points,
      onClose: () => {
        panel = null;
      },
    });
  }

  return {
    isOpen: () => panel !== null,
    toggle,
    confirm: () => panel?.confirm(),
    close: () => panel?.close(),
    openOnFirstVisit() {
      if (hasSeenHint(scene.registry, HELP_HINT)) return;
      markHintSeen(scene.registry, saves, HELP_HINT);
      toggle();
    },
  };
}
