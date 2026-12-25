import Phaser from 'phaser';
import { formatSeed } from '../../core/random/seed.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { fillTemplate, formatDuration } from '../ui/format.js';
import { createOptionList } from '../ui/optionList.js';
import { TEXT_STYLES } from '../ui/style.js';

const LAYOUT = {
  titleY: 28,
  firstLineY: 60,
  lineSpacing: 14,
  teamY: 158,
  portraitSize: 32,
  portraitGap: 4,
  optionsY: 196,
  optionSpacing: 18,
};

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data) {
    this.text = this.registry.get('text').gameOver;
    const centerX = this.scale.width / 2;
    this.add
      .text(centerX, LAYOUT.titleY, this.text.outcomes[data.outcome], TEXT_STYLES.title)
      .setOrigin(0.5);
    this.linesOf(data).forEach((line, index) =>
      this.add
        .text(centerX, LAYOUT.firstLineY + index * LAYOUT.lineSpacing, line, TEXT_STYLES.body)
        .setOrigin(0.5),
    );
    if (data.teamIds) this.showTeam(data.teamIds);
    createOptionList(this, {
      x: centerX,
      y: LAYOUT.optionsY,
      spacing: LAYOUT.optionSpacing,
      options: this.optionsOf(data),
    });
    const stopNavigation = listenNavigation(this.input.keyboard, {
      back: () => this.scene.start('Menu'),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  linesOf(data) {
    if (!data.stats) return [];
    const { text } = this;
    return [
      fillTemplate(text.floor, { floor: data.floor }),
      fillTemplate(text.defeated, { count: data.stats.defeated }),
      fillTemplate(text.recruited, { count: data.stats.recruited }),
      fillTemplate(text.time, { time: formatDuration(data.elapsedMs) }),
      fillTemplate(text.seed, { seed: formatSeed(data.seed) }),
    ];
  }

  optionsOf(data) {
    const newRun = { label: this.text.newRun, onPress: () => this.scene.start('TeamSelect', {}) };
    const menu = { label: this.text.back, onPress: () => this.scene.start('Menu') };
    if (data.seed === undefined) return [menu];
    const repeat = {
      label: this.text.repeatSeed,
      onPress: () => this.scene.start('TeamSelect', { seed: data.seed }),
    };
    return [repeat, newRun, menu];
  }

  showTeam(teamIds) {
    const pokedex = this.registry.get('pokedex');
    const portraits = createPortraitLoader(this, pokedex.typeChart);
    const { portraitSize, portraitGap, teamY } = LAYOUT;
    const rowWidth = teamIds.length * (portraitSize + portraitGap) - portraitGap;
    const firstX = (this.scale.width - rowWidth) / 2 + portraitSize / 2;
    teamIds.forEach((pokemonId, index) => {
      const x = firstX + index * (portraitSize + portraitGap);
      portraits.request(pokedex.getPokemon(pokemonId), (textureKey) =>
        this.add.image(x, teamY, textureKey).setDisplaySize(portraitSize, portraitSize),
      );
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => portraits.stop());
  }
}
