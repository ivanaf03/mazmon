import { ACCOUNT_STATUS } from '../../platform/account.js';
import { createButton } from '../ui/kit/button.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';
import { ACCOUNT_STATE_KEY, watchAccountState } from './accountState.js';

const NOTICE_WIDTH = 136;

export function createAccountCorner(scene, { onOpen }) {
  const { registry } = scene;
  const account = registry.get('account');
  const text = registry.get('text').account;
  if (account.state().status === ACCOUNT_STATUS.disabled) return;

  const right = VIEW.width - SPACING.small;
  const button = createButton(scene, {
    x: right,
    y: SPACING.small,
    origin: [1, 0],
    label: text.open,
    onPress: onOpen,
  });
  const notice = scene.add
    .text(right, button.bounds().bottom + SPACING.tiny, '', {
      ...TEXT_STYLES.plate,
      align: 'right',
      wordWrap: { width: NOTICE_WIDTH },
    })
    .setOrigin(1, 0);

  function render({ status }) {
    const isGuest = status === ACCOUNT_STATUS.guest;
    const message = account.hasEarlierProgress() ? text.savedNotice : text.notices[status];
    button.setLabel(isGuest ? text.signIn : text.open);
    notice.setText(message);
  }

  render(registry.get(ACCOUNT_STATE_KEY));
  watchAccountState(scene, render);
}
