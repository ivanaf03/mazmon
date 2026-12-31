import Phaser from 'phaser';
import { ACCOUNT_STATUS } from '../../platform/account.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { onClick } from '../ui/kit/click.js';
import { createPanel, raisePanel } from '../ui/kit/panel.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { ACCOUNT_STATE_KEY, watchAccountState } from './accountState.js';
import { drawAvatar } from './avatar.js';
import { createStatusLine } from './statusLine.js';

const CARD = { width: 148, height: 34 };
const AVATAR = { size: 24, pixel: 3 };
const LINES = { title: 10, status: 24 };
const INSET = (CARD.height - AVATAR.size) / 2;

function cornerArea() {
  return { x: VIEW.width - SPACING.small - CARD.width, y: SPACING.small, ...CARD };
}

function addTitle(scene, { x, y, width }) {
  const title = scene.add.text(x, y, '', TEXT_STYLES.body).setOrigin(0, 0.5);
  const fullSize = fontSizeOf(title);
  return (label) => {
    title.setText(label);
    shrinkText(title, { width }, fullSize);
  };
}

function addClickArea(scene, area, { onOpen, onHover }) {
  const zone = scene.add
    .zone(area.x, area.y, area.width, area.height)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true });
  zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => onHover(true));
  zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => onHover(false));
  onClick(zone, () => {
    playSound(scene, SOUND_EVENTS.select);
    onOpen();
  });
}

export function createAccountCorner(scene, { onOpen }) {
  const { registry } = scene;
  const account = registry.get('account');
  const text = registry.get('text').account;
  if (account.state().status === ACCOUNT_STATUS.disabled) return;

  const area = cornerArea();
  const textX = area.x + INSET + AVATAR.size + SPACING.medium;
  const width = area.x + area.width - SPACING.small - textX;
  const panel = createPanel(scene, area);
  const card = scene.add.graphics();
  const setTitle = addTitle(scene, { x: textX, y: area.y + LINES.title, width });
  const statusLine = createStatusLine(scene, { x: textX, y: area.y + LINES.status, width });
  let isHovered = false;

  function drawCard({ status }) {
    raisePanel(panel, isHovered);
    drawAvatar(card.clear(), { x: area.x + INSET, y: area.y + INSET, ...AVATAR, status });
  }

  function render(state) {
    const { status } = state;
    const message = account.hasEarlierProgress() ? text.savedNotice : text.shortNotices[status];
    drawCard(state);
    setTitle(status === ACCOUNT_STATUS.guest ? text.signIn : text.open);
    statusLine.show({ status, message });
  }

  addClickArea(scene, area, {
    onOpen,
    onHover: (hovered) => {
      isHovered = hovered;
      drawCard(registry.get(ACCOUNT_STATE_KEY));
    },
  });
  render(registry.get(ACCOUNT_STATE_KEY));
  watchAccountState(scene, render);
}
