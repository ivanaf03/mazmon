import Phaser from 'phaser';
import { canPull, pullCapsule } from '../../core/meta/capsule.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { createChanceTable } from '../../core/recruit/rarity.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { allySound } from '../audio/soundEvents.js';
import { createMachine } from '../capsule/machineArt.js';
import { flashCamera } from '../effects/cameraEffects.js';
import { createEffectKit } from '../effects/effectKit.js';
import { createRandom } from '../../core/random/rng.js';
import { seedFromTime } from '../../core/random/seed.js';
import { playPull } from '../capsule/pullSequence.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { createLantern } from '../ui/lantern.js';
import { goTo } from '../ui/sceneTransition.js';
import { AMBIENT_LOOPS, DURATIONS, RARITY_COLORS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const COLLECTION_KEY = 'collection';
const LAYOUT = {
  titleY: 6,
  coinsY: 30,
  leverY: 238,
  leverWidth: 170,
  hintY: 256,
  lanterns: [
    { x: 60, y: 70 },
    { x: 240, y: 70 },
  ],
  odds: { x: 290, y: 30, width: 182, height: 112 },
  reveal: { x: 290, y: 150, width: 182, height: 112 },
  lineHeight: 13,
  portraitSize: 48,
};
const MACHINE_CENTER_X = 150;
const CENTER = 0.5;
const EFFECTS_CHANNEL = 'effects';

export class CapsuleMachine extends Phaser.Scene {
  constructor() {
    super('CapsuleMachine');
  }

  init() {
    this.text = this.registry.get('text');
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.audio = this.registry.get('audio');
    this.pull = null;
    this.revealParts = [];
  }

  create() {
    const text = this.text.capsule;
    this.add
      .text(VIEW.width / 2, LAYOUT.titleY, text.title, TEXT_STYLES.title)
      .setOrigin(CENTER, 0);
    LAYOUT.lanterns.forEach((spot, index) =>
      createLantern(this, { ...spot, delay: (index * AMBIENT_LOOPS.lanternFlicker) / 2 }),
    );
    this.machine = createMachine(this);
    this.coins = this.add
      .text(MACHINE_CENTER_X, LAYOUT.coinsY, '', TEXT_STYLES.accent)
      .setOrigin(CENTER, 0);
    this.lever = createButton(this, {
      x: MACHINE_CENTER_X,
      y: LAYOUT.leverY,
      width: LAYOUT.leverWidth,
      label: fillTemplate(text.lever, { cost: this.balance.coins.capsuleCost }),
      onPress: () => this.startPull(),
    });
    this.hint = this.add
      .text(MACHINE_CENTER_X, LAYOUT.hintY, text.noCoins, { ...TEXT_STYLES.muted, align: 'center' })
      .setOrigin(CENTER, 0);
    this.portraits = createPortraitLoader(this, this.pokedex.typeChart);
    this.effects = createEffectKit(this, {
      config: this.balance.effects,
      roll: createRandom(seedFromTime(Date.now())).channel(EFFECTS_CHANNEL),
    });
    this.addOdds(text);
    createPanel(this, LAYOUT.reveal);
    this.listenControls();
    this.refresh();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.portraits.stop());
  }

  listenControls() {
    addBackControl(this, {
      x: VIEW.width - SPACING.small,
      y: SPACING.tiny,
      origin: [1, 0],
      label: this.text.back,
      onBack: () => this.leave(),
    });
    const stop = listenNavigation(this.input.keyboard, { confirm: () => this.confirm() });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => this.pull?.skip());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  collection() {
    return this.registry.get(COLLECTION_KEY);
  }

  refresh() {
    const coins = availableCoins(this.collection().wallet);
    const ready = canPull(this.collection(), this.balance.coins.capsuleCost);
    this.coins.setText(fillTemplate(this.text.capsule.coins, { coins }));
    this.lever.setDisabled(!ready || this.pull !== null);
    this.hint.setVisible(!ready);
  }

  addOdds(text) {
    const { odds } = LAYOUT;
    createPanel(this, odds);
    const left = odds.x + SPACING.medium;
    this.add.text(left, odds.y + SPACING.small, text.odds, TEXT_STYLES.accent);
    const table = createChanceTable(this.pokedex.allPokemon(), this.balance.recruit.rarityWeights);
    Object.entries(table.byRarity).forEach(([rarity, chance], index) => {
      const line = fillTemplate(text.oddsLine, {
        rarity: this.text.rarities[rarity],
        chance: formatPercent(chance, this.text),
      });
      this.add.text(
        left,
        odds.y + SPACING.section + index * LAYOUT.lineHeight,
        line,
        TEXT_STYLES.body,
      );
    });
  }

  confirm() {
    if (this.pull) this.pull.skip();
    else this.lever.press();
  }

  leave() {
    this.pull?.skip();
    goTo(this, 'Menu');
  }

  startPull() {
    const { capsuleCost } = this.balance.coins;
    if (this.pull || !canPull(this.collection(), capsuleCost)) return;
    const { collection, result } = pullCapsule(this.collection(), {
      pool: this.pokedex.allPokemon(),
      recruit: this.balance.recruit,
      cost: capsuleCost,
    });
    this.registry.set(COLLECTION_KEY, collection);
    this.registry.get('saves').save(SAVE_KINDS.collection, collection);
    this.clearReveal();
    const pokemon = this.pokedex.getPokemon(result.pokemonId);
    this.pull = playPull(this, {
      lever: this.machine.lever,
      color: RARITY_COLORS[pokemon.rarity],
      onReveal: (tray) => this.reveal(pokemon, { isNew: result.isNew, tray }),
    });
    this.refresh();
  }

  clearReveal() {
    this.revealParts.forEach((part) => part.destroy());
    this.revealParts = [];
  }

  reveal(pokemon, { isNew, tray }) {
    this.effects.reward(tray, RARITY_COLORS[pokemon.rarity]);
    this.pull = null;
    this.audio.play(allySound(pokemon.rarity));
    flashCamera(this, DURATIONS.medium);
    const { reveal, portraitSize } = LAYOUT;
    const centerX = reveal.x + reveal.width / 2;
    const text = this.text.capsule;
    this.revealParts = [
      this.add
        .text(centerX, reveal.y + SPACING.small, pokemon.name, TEXT_STYLES.accent)
        .setOrigin(CENTER, 0),
      this.add
        .text(
          centerX,
          reveal.y + reveal.height - SPACING.section,
          this.text.rarities[pokemon.rarity],
          TEXT_STYLES.body,
        )
        .setOrigin(CENTER, 0),
      this.add
        .text(
          centerX,
          reveal.y + reveal.height - SPACING.wide + SPACING.tiny,
          isNew ? text.isNew : text.repeated,
          isNew ? TEXT_STYLES.success : TEXT_STYLES.muted,
        )
        .setOrigin(CENTER, 0),
    ];
    this.portraits.request(pokemon, (key) => {
      const image = this.add
        .image(centerX, reveal.y + reveal.height / 2, key)
        .setDisplaySize(portraitSize, portraitSize);
      this.revealParts.push(image);
    });
    this.refresh();
  }
}
