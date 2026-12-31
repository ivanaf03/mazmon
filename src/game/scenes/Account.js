import Phaser from 'phaser';
import { ACCOUNT_STATUS, SIGN_OUT_RESULTS } from '../../platform/account.js';
import { ACCOUNT_STATE_KEY, watchAccountState } from '../account/accountState.js';
import { PROFILE_HEIGHT, createProfileCard } from '../account/profileCard.js';
import { createSavedList } from '../account/savedList.js';
import { addPanelBackControl } from '../ui/backControl.js';
import { addBackdrop } from '../ui/kit/backdrop.js';
import { openDialog } from '../ui/kit/dialog.js';
import { createList } from '../ui/kit/list.js';
import { addCenteredPanel } from '../ui/kit/overlay.js';
import { goTo } from '../ui/sceneTransition.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const PANEL = { width: 340, height: 234 };
const LAYOUT = { titleY: 18, profileY: 36, savedGap: 12, optionSpacing: 22, optionWidth: 170 };
const VIEWS = Object.freeze({ guest: 'guest', expired: 'expired', linked: 'linked' });

function viewOf({ status }) {
  if (status === ACCOUNT_STATUS.guest) return VIEWS.guest;
  return status === ACCOUNT_STATUS.expired ? VIEWS.expired : VIEWS.linked;
}

export class Account extends Phaser.Scene {
  constructor() {
    super('Account');
  }

  init() {
    this.allText = this.registry.get('text');
    this.text = this.allText.account;
    this.account = this.registry.get('account');
    this.view = viewOf(this.state);
    this.isBusy = false;
  }

  get state() {
    return this.registry.get(ACCOUNT_STATE_KEY);
  }

  create() {
    addBackdrop(this);
    const centerX = VIEW.width / 2;
    this.area = addCenteredPanel(this, PANEL.width, PANEL.height);
    this.add
      .text(centerX, this.area.y + LAYOUT.titleY, this.text.title, TEXT_STYLES.title)
      .setOrigin(0.5);
    this.addProfile();
    this.addOptions();
    addPanelBackControl(this, this.area, {
      label: this.allText.back,
      onBack: () => this.leave(),
    });
    watchAccountState(this, () => this.refresh());
  }

  addProfile() {
    const x = this.area.x + SPACING.wide;
    const y = this.area.y + LAYOUT.profileY;
    const width = PANEL.width - SPACING.wide * 2;
    this.profile = createProfileCard(this, { x, y, width });
    this.profile.show(this.describe());
    createSavedList(this, {
      x,
      y: y + PROFILE_HEIGHT + LAYOUT.savedGap,
      width,
      title: this.text.savedTitle[this.view],
      labels: this.text.saved,
    });
  }

  describe() {
    const { status, user } = this.state;
    const known = user ? { name: user.name, detail: user.email } : {};
    return {
      status,
      message: this.text.notices[status],
      ...this.text.profiles[this.view],
      ...(this.view === VIEWS.linked ? known : {}),
    };
  }

  refresh() {
    if (this.isBusy) return;
    if (viewOf(this.state) === this.view) this.profile.show(this.describe());
    else this.scene.restart();
  }

  addOptions() {
    const options = this.options();
    const lastY = this.area.y + PANEL.height - LAYOUT.optionSpacing;
    this.list = createList(this, {
      x: VIEW.width / 2,
      y: lastY - (options.length - 1) * LAYOUT.optionSpacing,
      spacing: LAYOUT.optionSpacing,
      width: LAYOUT.optionWidth,
      options,
    });
  }

  options() {
    const { text } = this;
    const privacy = { label: text.privacy, onPress: () => this.account.openPrivacy() };
    if (this.view !== VIEWS.linked) {
      return [{ label: text.signIn, onPress: () => this.signIn() }, privacy];
    }
    return [
      { label: text.signOut, onPress: () => this.signOut() },
      { label: text.remove, onPress: () => this.confirmRemoval() },
      privacy,
    ];
  }

  leave() {
    if (!this.isBusy) goTo(this, 'Menu');
  }

  async whileBusy(message, action, failure) {
    this.isBusy = true;
    this.list.setEnabled(false);
    this.profile.showStatus({ status: ACCOUNT_STATUS.syncing, message });
    const problem = await action().catch((error) => {
      console.warn('Account action failed', error);
      return failure;
    });
    if (problem) this.explain(problem);
  }

  explain(message) {
    openDialog(this, {
      message,
      confirmLabel: this.allText.menu.understood,
      onConfirm: () => this.scene.restart(),
    });
  }

  signIn() {
    this.whileBusy(this.text.opening, () => this.account.signIn(), this.text.signInFailed);
  }

  signOut() {
    const problems = {
      [SIGN_OUT_RESULTS.notSaved]: this.text.signOutNotSaved,
      [SIGN_OUT_RESULTS.runPending]: this.text.signOutRunPending,
    };
    const action = async () => problems[await this.account.signOut()];
    this.whileBusy(this.text.signingOut, action, this.text.signOutNotSaved);
  }

  confirmRemoval() {
    this.isBusy = true;
    this.list.setEnabled(false);
    openDialog(this, {
      message: this.text.removeQuestion,
      confirmLabel: this.text.removeConfirm,
      cancelLabel: this.allText.menu.cancel,
      onConfirm: () => this.remove(),
      onCancel: () => this.scene.restart(),
    });
  }

  remove() {
    this.whileBusy(this.text.removing, () => this.account.deleteAccount(), this.text.removeFailed);
  }
}
