import Phaser from 'phaser';
import { pickOne } from '../../core/random/pick.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { RUN_RESULTS } from '../../core/stats/playerStats.js';
import { listenNavigation } from '../../platform/input.js';
import { createAccountCorner } from '../account/accountCorner.js';
import { ACCOUNT_STATE_KEY, watchAccountState } from '../account/accountState.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { createDungeonBackdrop } from '../menu/dungeonBackdrop.js';
import { createMachineButton } from '../menu/machineButton.js';
import { createMascot, queueMascot } from '../menu/mascot.js';
import { createOfflineBadge } from '../menu/offlineBadge.js';
import { OPTION_ICONS } from '../menu/optionIcons.js';
import { createSplash } from '../menu/splash.js';
import { recordRunEnd } from '../run/runRecord.js';
import { fillTemplate } from '../ui/format.js';
import { openDialog } from '../ui/kit/dialog.js';
import { createList } from '../ui/kit/list.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo, isLeaving } from '../ui/sceneTransition.js';
import { watchStorageWarning } from '../ui/storageWarning.js';
import { AMBIENT_LOOPS, LOGO, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = {
  titleY: 44,
  panelTop: 78,
  optionWidth: 150,
  optionSpacing: 19,
  machineGap: 18,
  mascotGap: 36,
  mascotY: 200,
  splash: { x: 78, y: 48, width: 132 },
};
const PANEL_PADDING = SPACING.medium;
const TITLE_FLOAT = { distance: 2, ease: 'Sine.easeInOut' };
const BACKDROP_CHANNEL = 'backdrop';
const SPLASH_CHANNEL = 'splash';
const FOREVER = -1;

export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  init() {
    this.text = this.registry.get('text');
    this.audio = this.registry.get('audio');
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.account = this.registry.get('account');
    this.isDialogOpen = false;
    this.isChoicePostponed = false;
    const saved = this.closeLegacyRun(this.registry.get('saves').load(SAVE_KINDS.run));
    this.savedSession = saved ? this.registry.get('floorPlanner').resume(saved) : null;
    this.random = createRandom(seedFromTime(Date.now()));
    this.environment = pickOne(
      this.pokedex.poolEnvironments(),
      this.random.channel(BACKDROP_CHANNEL),
    );
  }

  preload() {
    queueMascot(this, { pokedex: this.pokedex, balance: this.balance });
  }

  create() {
    createDungeonBackdrop(this, {
      environment: this.environment,
      layout: this.registry.get('roomLayout'),
      roll: this.random.channel(BACKDROP_CHANNEL),
    });
    this.addTitle();
    this.addSplash();
    this.addOptions();
    this.addMascot();
    this.add
      .text(
        VIEW.width - SPACING.small,
        VIEW.height - SPACING.tiny,
        this.text.menu.version,
        TEXT_STYLES.muted,
      )
      .setOrigin(1, 1);
    createOfflineBadge(this, this.text.menu.offline);
    this.audio.playMusic(MUSIC_TRACKS.menu);
    watchStorageWarning(this, this.text.storageUnavailable);
    this.addAccount();
    if (this.legacyClosed) this.explain(this.text.menu.legacyRunClosed);
    else this.reviewAccount();
  }

  addAccount() {
    const open = () => {
      if (!this.isDialogOpen) goTo(this, 'Account');
    };
    createAccountCorner(this, { onOpen: open });
    watchAccountState(this, () => this.reviewAccount());
    const stop = listenNavigation(this.input.keyboard, { account: open });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  get coins() {
    return availableCoins(this.registry.get('collection').wallet);
  }

  reviewAccount() {
    if (this.isDialogOpen || isLeaving(this)) return;
    if (this.registry.get(ACCOUNT_STATE_KEY).signInFailed) {
      this.account.dismissSignInFailure();
      this.explain(this.text.account.signInFailed);
      return;
    }
    const pending = this.account.pendingRun();
    if (pending?.isChoice) {
      this.askWhichRun(pending);
      return;
    }
    if (pending) this.account.takeCloudRun(pending);
    if (pending || this.coins !== this.shownCoins) this.scene.restart();
  }

  askWhichRun(pending) {
    if (this.isChoicePostponed) return;
    const { account } = this.text;
    const describe = (template, { run }) =>
      fillTemplate(template, { summary: this.summaryOf(run, this.text.menu.runSummary) });
    this.openMenuDialog({
      message: fillTemplate(account.runChoice, {
        local: describe(account.localRun, pending.localRun),
        cloud: describe(account.cloudRun, pending.cloudRun.data),
      }),
      confirmLabel: account.keepLocal,
      cancelLabel: account.takeCloud,
      onConfirm: () => this.account.keepLocalRun(pending),
      onCancel: () => {
        this.account.takeCloudRun(pending);
        this.scene.restart();
      },
      onBack: () => {
        this.isChoicePostponed = true;
      },
    });
  }

  openMenuDialog({ onConfirm, onCancel, onBack, ...config }) {
    const closing = (action) => () => {
      this.isDialogOpen = false;
      this.list.setEnabled(true);
      action?.();
    };
    this.isDialogOpen = true;
    this.list.setEnabled(false);
    openDialog(this, {
      ...config,
      onConfirm: closing(onConfirm),
      onCancel: closing(onCancel),
      ...(onBack ? { onBack: closing(onBack) } : {}),
    });
  }

  closeLegacyRun(saved) {
    this.legacyClosed = Boolean(saved?.legacyRun);
    if (!this.legacyClosed) return saved;
    this.registry.get('saves').remove(SAVE_KINDS.run);
    recordRunEnd(this.registry, saved.legacyRun, RUN_RESULTS.abandoned);
    return null;
  }

  explain(message) {
    this.openMenuDialog({
      message,
      confirmLabel: this.text.menu.understood,
      onConfirm: () => this.reviewAccount(),
    });
  }

  addTitle() {
    const centerX = VIEW.width / 2;
    const title = this.add.image(centerX, LAYOUT.titleY, LOGO.key).setScale(LOGO.scale);
    this.tweens.add({
      targets: title,
      y: LAYOUT.titleY - TITLE_FLOAT.distance,
      duration: AMBIENT_LOOPS.titleFloat,
      ease: TITLE_FLOAT.ease,
      yoyo: true,
      repeat: FOREVER,
    });
  }

  addSplash() {
    createSplash(this, {
      ...LAYOUT.splash,
      message: pickOne(this.text.menu.splashes, this.random.channel(SPLASH_CHANNEL)),
    });
  }

  addOptions() {
    this.shownCoins = this.coins;
    const options = this.options();
    const centerX = VIEW.width / 2;
    const firstY = LAYOUT.panelTop + PANEL_PADDING + LAYOUT.optionSpacing / 2;
    createPanel(this, {
      x: centerX - LAYOUT.optionWidth / 2 - PANEL_PADDING * 2,
      y: LAYOUT.panelTop,
      width: LAYOUT.optionWidth + PANEL_PADDING * 4,
      height: options.length * LAYOUT.optionSpacing + PANEL_PADDING * 2,
    });
    this.list = createList(this, {
      x: centerX,
      y: firstY,
      spacing: LAYOUT.optionSpacing,
      width: LAYOUT.optionWidth,
      options,
    });
    this.addMachineButton(options, firstY);
  }

  addMachineButton(options, firstY) {
    const index = options.findIndex((option) => option.id === 'capsule');
    createMachineButton(this, {
      x: VIEW.width / 2 - LAYOUT.optionWidth / 2 - PANEL_PADDING * 2 - LAYOUT.machineGap,
      y: firstY + index * LAYOUT.optionSpacing,
      lit: this.shownCoins >= this.balance.coins.capsuleCost,
      onPress: () => goTo(this, 'CapsuleMachine'),
    });
  }

  addMascot() {
    createMascot(this, {
      x: VIEW.width / 2 - LAYOUT.optionWidth / 2 - PANEL_PADDING * 2 - LAYOUT.mascotGap,
      y: LAYOUT.mascotY,
      mascotId: this.balance.menu.mascotId,
    });
  }

  options() {
    const { menu } = this.text;
    const option = (key, onPress) => ({
      id: key,
      label: menu[key],
      hint: menu.hints[key],
      icon: OPTION_ICONS[key],
      onPress,
    });
    const [first, ...others] = [
      ...(this.savedSession
        ? [
            {
              ...option('continue', () => goTo(this, 'Dungeon', this.savedSession)),
              hint: this.summaryOf(this.savedSession.run),
            },
          ]
        : []),
      option('newRun', () => this.newRun()),
      {
        ...option('capsule', () => goTo(this, 'CapsuleMachine')),
        label: fillTemplate(menu.capsule, { coins: this.shownCoins }),
      },
      option('wiki', () => goTo(this, 'Wiki')),
      option('stats', () => goTo(this, 'Stats')),
      option('ranking', () => goTo(this, 'Ranking')),
      option('settings', () => goTo(this, 'Settings', { returnTo: 'Menu' })),
      option('credits', () => goTo(this, 'Credits')),
      option('testRoom', () => goTo(this, 'TestSetup')),
    ];
    return [{ ...first, primary: true }, ...others];
  }

  summaryOf(run, template = this.text.menu.savedRun) {
    const names = run.team.members.map((member) => this.pokedex.getPokemon(member.pokemonId).name);
    return fillTemplate(template, {
      floor: fillTemplate(this.text.run.floor, { floor: run.floor }),
      team: names.join(this.text.listSeparator),
    });
  }

  newRun() {
    const startNew = () => goTo(this, 'TeamSelect', {});
    if (!this.savedSession) {
      startNew();
      return;
    }
    const text = this.text.menu;
    this.openMenuDialog({
      message: text.overwrite,
      confirmLabel: text.overwriteConfirm,
      cancelLabel: text.cancel,
      onConfirm: () => this.abandonSaved(startNew),
    });
  }

  abandonSaved(then) {
    this.registry.get('saves').remove(SAVE_KINDS.run);
    recordRunEnd(this.registry, this.savedSession.run, RUN_RESULTS.abandoned);
    this.savedSession = null;
    then();
  }
}
