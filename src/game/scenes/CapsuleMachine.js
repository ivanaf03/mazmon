import Phaser from 'phaser';
import { PRESS_ACTIONS, PULL_STEPS, holdsCoin, pressActionOf } from '../../core/meta/pullFlow.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { queueCapsuleArt, releaseCapsuleArt } from '../capsule/capsuleAssets.js';
import { createPressGate, listenCapsuleControls } from '../capsule/capsuleControls.js';
import { CAPSULE_LAYOUT } from '../capsule/capsuleLayout.js';
import { createCapsuleWords } from '../capsule/capsuleTexts.js';
import { createCoinDish } from '../capsule/coinDish.js';
import { createCoinPurse } from '../capsule/coinPurse.js';
import { listenCrankDrag } from '../capsule/crankDrag.js';
import { createCrankRig } from '../capsule/crankRig.js';
import { createGuidePanel } from '../capsule/guidePanel.js';
import { createHelpControl } from '../capsule/helpPanel.js';
import { startIdleLife } from '../capsule/idleLife.js';
import { restMachine } from '../capsule/machinePose.js';
import { createMachineView } from '../capsule/machineView.js';
import { createPrizePanel } from '../capsule/prizePanel.js';
import { createPromptLine } from '../capsule/promptLine.js';
import { createPullDirector } from '../capsule/pullDirector.js';
import { createRevealStage } from '../capsule/revealStage.js';
import { createWorkshop } from '../capsule/workshop.js';
import { createEffectKit } from '../effects/effectKit.js';
import { addBackControl } from '../ui/backControl.js';
import { shrinkText } from '../ui/fitText.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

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
    this.purse = createCoinPurse(this.registry);
    this.words = createCapsuleWords(this.text, {
      coins: this.balance.coins,
      pulses: this.balance.capsule.pulses,
    });
  }

  preload() {
    queueCapsuleArt(this.load);
  }

  create() {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.release());
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.addMachine();
    this.addPanels();
    this.addMainControls();
    this.listenMachine();
    this.stage = createRevealStage(this, {
      view: this.view,
      rig: this.rig,
      text: this.text,
      audio: this.audio,
      typeChart: this.pokedex.typeChart,
      portraits: this.portraits,
      silhouetteMs: this.balance.capsule.steps.silhouetteMs,
    });
    this.director = this.createDirector();
    this.refresh();
    this.prizes.showRecent(this.purse.collection());
    this.help.openOnFirstVisit();
  }

  addMachine() {
    const { effects, capsule } = this.balance;
    const roll = createRandom(seedFromTime(Date.now())).channel(RANDOM_CHANNEL);
    this.effects = createEffectKit(this, { config: effects, roll });
    this.reduced = this.effects.isReduced();
    createWorkshop(this, { effects: this.effects, rules: capsule.idle });
    const title = this.add
      .text(VIEW.width / 2, CAPSULE_LAYOUT.titleY, this.text.capsule.title, TEXT_STYLES.title)
      .setOrigin(0.5, 0);
    shrinkText(title, { width: CAPSULE_LAYOUT.titleWidth });
    this.view = createMachineView(this);
    this.idle = startIdleLife(this, {
      view: this.view,
      effects: this.effects,
      roll,
      rules: capsule.idle,
    });
    this.rig = createCrankRig(this, {
      view: this.view,
      notches: capsule.crankNotches,
      audio: this.audio,
      reduced: this.reduced,
    });
  }

  addPanels() {
    const { recruit, coins, capsule } = this.balance;
    this.guide = createGuidePanel(this, {
      text: this.text,
      labels: this.words.guide,
      onHelp: () => this.help.toggle(),
    });
    this.prizes = createPrizePanel(this, {
      text: this.text,
      chances: createChanceTable(this.pokedex.poolPokemon(), recruit.rarityWeights).byRarity,
      portraits: this.portraits,
      pokedex: this.pokedex,
      rules: { recruit, cost: coins.capsuleCost, count: capsule.shelfSize },
    });
    this.help = createHelpControl(this, {
      text: this.text,
      points: this.words.helpPoints,
      saves: this.registry.get('saves'),
    });
  }

  addMainControls() {
    const { button } = CAPSULE_LAYOUT;
    this.prompt = createPromptLine(this, { reduced: this.reduced });
    this.button = createButton(this, {
      x: VIEW.width / 2,
      y: button.y,
      width: button.width,
      label: this.words.moments[PULL_STEPS.idle].button,
      onPress: () => this.press(),
    });
    addBackControl(this, {
      x: VIEW.width - SPACING.small,
      y: SPACING.tiny,
      origin: [1, 0],
      label: this.text.back,
      onBack: () => this.leave(),
    });
    this.gate = createPressGate(this, this.balance.capsule.steps.pressLockMs);
    listenCapsuleControls(this, {
      onEmptyPress: () => this.pressOutside(),
      onHelp: () => this.help.toggle(),
      onConfirm: () => this.confirm(),
    });
  }

  listenMachine() {
    this.dish = createCoinDish(this, {
      view: this.view,
      reduced: this.reduced,
      canInsert: () => this.canInsert(),
      onInsert: () => this.director.insertCoin(),
      onBlocked: () => this.refuse(this.words.moments.noCoins.prompt),
    });
    listenCrankDrag(this, {
      view: this.view,
      rig: this.rig,
      followMs: this.balance.capsule.steps.crankFollowMs,
      canTurn: () => this.director.isIn(PULL_STEPS.ready) && !this.help.isOpen(),
      onBlocked: () => this.refuseCrank(),
      onGrab: () => this.startTurning(),
      onWrongWay: () => this.prompt.warn(this.words.wrongWay),
      onClick: () => this.turnCrank(),
      onTurned: () => this.turnCrank(),
    });
  }

  createDirector() {
    return createPullDirector(this, {
      pulses: this.balance.capsule.pulses,
      context: {
        scene: this,
        view: this.view,
        rig: this.rig,
        dish: this.dish,
        effects: this.effects,
        audio: this.audio,
        timings: this.balance.capsule.steps,
        reduced: this.reduced,
        lookAt: this.idle.lookAt,
        blink: this.idle.blink,
        showRarity: (context) => this.stage.showRarity(context),
      },
      onStep: (flow, details) => this.onStep(flow, details),
    });
  }

  canInsert() {
    return this.director.isIn(PULL_STEPS.idle) && this.purse.canAfford() && !this.help.isOpen();
  }

  refresh() {
    const flow = this.director.flow();
    const isIdle = flow.step === PULL_STEPS.idle;
    const isBroke = isIdle && !this.purse.canAfford();
    const offersCoin = isIdle && !isBroke;
    const moment = this.words.moments[isBroke ? 'noCoins' : flow.step];
    const coins = this.purse.coinsLeft(holdsCoin(flow));
    this.guide.setCoins(coins);
    this.guide.showStep(flow.step);
    this.dish.show({ spare: offersCoin ? coins - 1 : coins, offersCoin });
    this.idle.setSlotReady(offersCoin);
    this.idle.setCrankReady(flow.step === PULL_STEPS.ready);
    this.prompt.show(moment);
    this.button.setLabel(moment.button);
    this.button.setDisabled(isBroke);
  }

  confirm() {
    if (this.help.isOpen()) this.help.confirm();
    else this.button.press();
  }

  press() {
    if (this.help.isOpen() || !this.gate.accept()) return;
    const actions = {
      [PRESS_ACTIONS.insert]: () => this.canInsert() && this.director.insertCoin(),
      [PRESS_ACTIONS.turn]: () => this.turnCrank(),
      [PRESS_ACTIONS.skip]: () => this.director.skip(),
      [PRESS_ACTIONS.close]: () => this.director.close(),
    };
    actions[pressActionOf(this.director.flow())]();
  }

  pressOutside() {
    const action = pressActionOf(this.director.flow());
    if (action === PRESS_ACTIONS.skip || action === PRESS_ACTIONS.close) this.press();
  }

  refuseCrank() {
    if (this.director.isIn(PULL_STEPS.idle)) this.rig.refuse();
    this.refuse(this.purse.canAfford() ? this.words.blocked : this.words.moments.noCoins.prompt);
  }

  refuse(warning) {
    if (this.director.isIn(PULL_STEPS.idle)) this.prompt.warn(warning);
    else this.pressOutside();
  }

  startTurning() {
    this.idle.setCrankReady(false);
    this.prompt.show(this.words.moments.turning);
  }

  turnCrank() {
    if (!this.director.isIn(PULL_STEPS.ready)) return;
    const pull = this.purse.pull();
    this.portraits.request(pull.pokemon, () => {});
    this.director.turnCrank(pull);
  }

  onStep(flow, { pull, skipped }) {
    this.refresh();
    if (flow.step === PULL_STEPS.idle) this.stage.close();
    if (flow.step === PULL_STEPS.ready) {
      this.dish.hide();
      restMachine(this.view, this.rig);
    }
    if (flow.step !== PULL_STEPS.reveal) return;
    this.stage.open(pull, { skipped });
    this.prizes.showRecent(this.purse.collection());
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
