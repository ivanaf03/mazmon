import Phaser from 'phaser';
import { canPull, pullCapsule } from '../../core/meta/capsule.js';
import { PRESS_ACTIONS, PULL_STEPS, pressActionOf } from '../../core/meta/pullFlow.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { queueCapsuleArt, releaseCapsuleArt } from '../capsule/capsuleAssets.js';
import { createPressGate, listenCapsuleControls } from '../capsule/capsuleControls.js';
import { CAPSULE_LAYOUT } from '../capsule/capsuleLayout.js';
import { createCapsuleWords } from '../capsule/capsuleTexts.js';
import { createHelpControl } from '../capsule/helpPanel.js';
import { startIdleLife } from '../capsule/idleLife.js';
import { createMachineView } from '../capsule/machineView.js';
import { createPullDirector } from '../capsule/pullDirector.js';
import { createRevealStage } from '../capsule/revealStage.js';
import { createShelf } from '../capsule/shelf.js';
import { createSidePanel } from '../capsule/sidePanel.js';
import { createWorkshop } from '../capsule/workshop.js';
import { createEffectKit } from '../effects/effectKit.js';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { RARITY_COLORS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const COLLECTION_KEY = 'collection';
const RANDOM_CHANNEL = 'capsuleScene';

export class CapsuleMachine extends Phaser.Scene {
  constructor() {
    super('CapsuleMachine');
  }

  init() {
    this.text = this.registry.get('text');
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.audio = this.registry.get('audio');
    this.saves = this.registry.get('saves');
    this.chances = createChanceTable(
      this.pokedex.allPokemon(),
      this.balance.recruit.rarityWeights,
    ).byRarity;
    this.words = createCapsuleWords(this.text, {
      coins: this.balance.coins,
      pulses: this.balance.capsule.pulses,
      chances: this.chances,
    });
  }

  preload() {
    queueCapsuleArt(this.load);
  }

  create() {
    const roll = createRandom(seedFromTime(Date.now())).channel(RANDOM_CHANNEL);
    this.effects = createEffectKit(this, { config: this.balance.effects, roll });
    createWorkshop(this, { effects: this.effects, rules: this.balance.capsule.idle });
    this.add
      .text(VIEW.width / 2, CAPSULE_LAYOUT.titleY, this.text.capsule.title, TEXT_STYLES.title)
      .setOrigin(0.5, 0);
    this.view = createMachineView(this);
    this.idle = startIdleLife(this, {
      view: this.view,
      effects: this.effects,
      roll,
      rules: this.balance.capsule.idle,
    });
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.side = createSidePanel(this, {
      text: this.text,
      chances: this.chances,
      onHelp: () => this.help.toggle(),
    });
    this.shelf = createShelf(this, {
      text: this.text,
      portraits: this.portraits,
      pokedex: this.pokedex,
      rules: {
        recruit: this.balance.recruit,
        cost: this.balance.coins.capsuleCost,
        count: this.balance.capsule.shelfSize,
      },
    });
    this.help = createHelpControl(this, {
      text: this.text,
      points: this.words.helpPoints,
      saves: this.saves,
    });
    this.stage = createRevealStage(this, {
      view: this.view,
      text: this.text,
      audio: this.audio,
      typeChart: this.pokedex.typeChart,
      portraits: this.portraits,
      silhouetteMs: this.balance.capsule.steps.silhouetteMs,
    });
    this.addMainControls();
    this.director = this.createDirector();
    this.refresh();
    this.shelf.showRecent(this.collection());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.release());
    this.help.openOnFirstVisit();
  }

  addMainControls() {
    const { button, footerY } = CAPSULE_LAYOUT;
    this.button = createButton(this, {
      x: VIEW.width / 2,
      y: button.y,
      width: button.width,
      label: this.words.turn,
      onPress: () => this.handlePress({ allowStart: true }),
    });
    this.footer = this.add
      .text(VIEW.width / 2, footerY, '', { ...TEXT_STYLES.muted, align: 'center' })
      .setOrigin(0.5, 0);
    addBackControl(this, {
      x: VIEW.width - SPACING.small,
      y: SPACING.tiny,
      origin: [1, 0],
      label: this.text.back,
      onBack: () => this.leave(),
    });
    this.gate = createPressGate(this, this.balance.capsule.steps.pressLockMs);
    listenCapsuleControls(this, {
      view: this.view,
      commitTurn: this.balance.capsule.crankCommitTurn,
      canTurn: () => this.director.isIdle() && this.canAfford() && !this.help.isOpen(),
      onPress: (options) => this.handlePress(options),
      onHelp: () => this.help.toggle(),
      onConfirm: () => this.confirm(),
    });
  }

  createDirector() {
    return createPullDirector(this, {
      pulses: this.balance.capsule.pulses,
      context: {
        scene: this,
        view: this.view,
        effects: this.effects,
        audio: this.audio,
        timings: this.balance.capsule.steps,
        reduced: this.effects.isReduced(),
        showRarity: (context) => this.stage.showRarity(context),
      },
      onStep: (flow, details) => this.onStep(flow, details),
    });
  }

  collection() {
    return this.registry.get(COLLECTION_KEY);
  }

  canAfford() {
    return canPull(this.collection(), this.balance.coins.capsuleCost);
  }

  refresh() {
    const { step } = this.director.flow();
    const idle = step === PULL_STEPS.idle;
    const ready = this.canAfford();
    this.side.setCoins(availableCoins(this.collection().wallet));
    this.idle.setCoinsReady(idle && ready);
    const labels = {
      [PULL_STEPS.idle]: this.words.turn,
      [PULL_STEPS.reveal]: this.text.capsule.close,
    };
    this.button.setLabel(labels[step] ?? this.text.capsule.skip);
    this.button.setDisabled(idle && !ready);
    this.footer.setText(idle && !ready ? this.words.noCoins : this.text.capsule.controls);
  }

  confirm() {
    if (this.help.isOpen()) this.help.confirm();
    else this.button.press();
  }

  handlePress({ allowStart }) {
    if (this.help.isOpen() || !this.gate.accept()) return;
    const action = pressActionOf(this.director.flow());
    if (action !== PRESS_ACTIONS.start) this.director.skip();
    else if (allowStart) this.startPull();
  }

  startPull() {
    if (!this.canAfford()) return;
    const { collection, result } = pullCapsule(this.collection(), {
      pool: this.pokedex.allPokemon(),
      recruit: this.balance.recruit,
      cost: this.balance.coins.capsuleCost,
    });
    this.registry.set(COLLECTION_KEY, collection);
    this.saves.save(SAVE_KINDS.collection, collection);
    const pokemon = this.pokedex.getPokemon(result.pokemonId);
    this.portraits.request(pokemon, () => {});
    this.director.start({
      pokemon,
      isNew: result.isNew,
      color: RARITY_COLORS[pokemon.rarity],
      rule: this.balance.capsule.rarityEffects[pokemon.rarity],
      rarityShown: false,
      melodyPlayed: false,
    });
  }

  onStep(flow, { pull, skipped }) {
    this.refresh();
    if (flow.step === PULL_STEPS.idle) this.stage.close();
    if (flow.step !== PULL_STEPS.reveal) return;
    this.stage.open(pull, { skipped });
    this.shelf.showRecent(this.collection());
  }

  leave() {
    if (this.help.isOpen()) {
      this.help.close();
      return;
    }
    goTo(this, 'Menu');
  }

  release() {
    this.portraits.stop();
    this.view.lanterns.maskShape?.destroy();
    releaseCapsuleArt(this.textures);
  }
}
