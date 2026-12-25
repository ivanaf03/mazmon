import Phaser from 'phaser';
import { pickOne } from '../../core/random/pick.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { RUN_RESULTS } from '../../core/stats/playerStats.js';
import { queueBiomeTiles } from '../assets/biomeTiles.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { createDungeonBackdrop } from '../menu/dungeonBackdrop.js';
import { createMachineButton } from '../menu/machineButton.js';
import { recordRunEnd } from '../run/runRecord.js';
import { fillTemplate } from '../ui/format.js';
import { openDialog } from '../ui/kit/dialog.js';
import { createList } from '../ui/kit/list.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { watchStorageWarning } from '../ui/storageWarning.js';
import { AMBIENT_LOOPS, LOGO, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = { titleY: 44, panelTop: 84, optionWidth: 150, optionSpacing: 20, machineGap: 18 };
const PANEL_PADDING = SPACING.medium;
const TITLE_FLOAT = { distance: 2, ease: 'Sine.easeInOut' };
const BACKDROP_CHANNEL = 'backdrop';
const FOREVER = -1;

export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  init() {
    this.text = this.registry.get('text');
    this.audio = this.registry.get('audio');
    this.pokedex = this.registry.get('pokedex');
    const saved = this.closeLegacyRun(this.registry.get('saves').load(SAVE_KINDS.run));
    this.savedSession = saved ? this.registry.get('floorPlanner').resume(saved) : null;
    this.random = createRandom(seedFromTime(Date.now()));
    this.environment = pickOne(
      this.pokedex.allEnvironments(),
      this.random.channel(BACKDROP_CHANNEL),
    );
  }

  preload() {
    this.audio.queueMusic(this.load, MUSIC_TRACKS.menu);
    queueBiomeTiles(this, [this.environment], this.registry.get('roomLayout').tileSize);
  }

  create() {
    createDungeonBackdrop(this, {
      environment: this.environment,
      layout: this.registry.get('roomLayout'),
      roll: this.random.channel(BACKDROP_CHANNEL),
    });
    this.addTitle();
    this.addOptions();
    this.add
      .text(
        VIEW.width - SPACING.small,
        VIEW.height - SPACING.tiny,
        this.text.menu.version,
        TEXT_STYLES.muted,
      )
      .setOrigin(1, 1);
    this.audio.playMusic(MUSIC_TRACKS.menu);
    watchStorageWarning(this, this.text.storageUnavailable);
    if (this.legacyClosed) this.explainLegacyRun();
  }

  closeLegacyRun(saved) {
    this.legacyClosed = Boolean(saved?.legacyRun);
    if (!this.legacyClosed) return saved;
    this.registry.get('saves').remove(SAVE_KINDS.run);
    recordRunEnd(this.registry, saved.legacyRun, RUN_RESULTS.abandoned);
    return null;
  }

  explainLegacyRun() {
    const text = this.text.menu;
    this.list.setEnabled(false);
    openDialog(this, {
      message: text.legacyRunClosed,
      confirmLabel: text.understood,
      onConfirm: () => this.list.setEnabled(true),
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

  addOptions() {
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
    const coins = availableCoins(this.registry.get('collection').wallet);
    createMachineButton(this, {
      x: VIEW.width / 2 - LAYOUT.optionWidth / 2 - PANEL_PADDING * 2 - LAYOUT.machineGap,
      y: firstY + index * LAYOUT.optionSpacing,
      lit: coins >= this.registry.get('balance').coins.capsuleCost,
      onPress: () => goTo(this, 'CapsuleMachine'),
    });
  }

  options() {
    const { menu } = this.text;
    const option = (key, onPress) => ({
      id: key,
      label: menu[key],
      hint: menu.hints[key],
      onPress,
    });
    return [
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
        label: fillTemplate(menu.capsule, {
          coins: availableCoins(this.registry.get('collection').wallet),
        }),
      },
      option('wiki', () => goTo(this, 'Wiki')),
      option('stats', () => goTo(this, 'Stats')),
      option('settings', () => goTo(this, 'Settings', { returnTo: 'Menu' })),
      option('credits', () => goTo(this, 'Credits')),
      option('testRoom', () => goTo(this, 'TestSetup')),
    ];
  }

  summaryOf(run) {
    const names = run.team.members.map((member) => this.pokedex.getPokemon(member.pokemonId).name);
    return fillTemplate(this.text.menu.savedRun, {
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
    this.list.setEnabled(false);
    openDialog(this, {
      message: text.overwrite,
      confirmLabel: text.overwriteConfirm,
      cancelLabel: text.cancel,
      onConfirm: () => this.abandonSaved(startNew),
      onCancel: () => this.list.setEnabled(true),
    });
  }

  abandonSaved(then) {
    this.registry.get('saves').remove(SAVE_KINDS.run);
    recordRunEnd(this.registry, this.savedSession.run, RUN_RESULTS.abandoned);
    this.savedSession = null;
    then();
  }
}
