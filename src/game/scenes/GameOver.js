import Phaser from 'phaser';
import { formatSeed } from '../../core/random/seed.js';
import { RUN_RESULTS } from '../../core/stats/playerStats.js';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate, formatDuration } from '../ui/format.js';
import { addBackdrop } from '../ui/kit/backdrop.js';
import { createList } from '../ui/kit/list.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = {
  panel: { x: 90, y: 8, width: 300, height: 254 },
  titleY: 30,
  firstLineY: 58,
  lineSpacing: 16,
  teamY: 158,
  portraitSize: 32,
  portraitGap: 4,
  optionsY: 190,
  optionSpacing: 19,
  optionWidth: 160,
};
const OUTCOME_STYLES = { victory: TEXT_STYLES.success, defeat: TEXT_STYLES.danger };

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data) {
    addBackdrop(this);
    this.text = this.registry.get('text').gameOver;
    const centerX = VIEW.width / 2;
    createPanel(this, LAYOUT.panel);
    this.add
      .text(centerX, LAYOUT.titleY, this.text.outcomes[data.outcome], {
        ...TEXT_STYLES.title,
        color: OUTCOME_STYLES[data.outcome].color,
      })
      .setOrigin(0.5);
    this.linesOf(data).forEach((line, index) =>
      this.add
        .text(centerX, LAYOUT.firstLineY + index * LAYOUT.lineSpacing, line, TEXT_STYLES.body)
        .setOrigin(0.5),
    );
    if (data.teamIds) this.showTeam(data.teamIds);
    createList(this, {
      x: centerX,
      y: LAYOUT.optionsY,
      spacing: LAYOUT.optionSpacing,
      width: LAYOUT.optionWidth,
      options: this.optionsOf(data),
    });
    const stopNavigation = listenNavigation(this.input.keyboard, {
      back: () => {
        playSound(this, SOUND_EVENTS.back);
        goTo(this, 'Menu');
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  linesOf(data) {
    if (!data.stats) return [];
    const { text } = this;
    return [
      fillTemplate(text.floor, {
        floor: data.floor,
        total: this.registry.get('pokedex').allFloors().length,
        level: data.stats.highestLevel,
      }),
      fillTemplate(text.defeated, { count: data.stats.defeated }),
      fillTemplate(text.recruited, { count: data.stats.recruited }),
      fillTemplate(text.time, { time: formatDuration(data.elapsedMs) }),
      fillTemplate(text.seed, { seed: formatSeed(data.seed) }),
    ];
  }

  optionsOf(data) {
    const newRun = { label: this.text.newRun, onPress: () => goTo(this, 'TeamSelect', {}) };
    const menu = { label: this.text.back, onPress: () => goTo(this, 'Menu') };
    if (data.seed === undefined) return [menu];
    const repeat = {
      label: this.text.repeatSeed,
      onPress: () => goTo(this, 'TeamSelect', { seed: data.seed }),
    };
    if (data.outcome !== RUN_RESULTS.victory) return [repeat, newRun, menu];
    const ranking = { label: this.text.ranking, onPress: () => goTo(this, 'Ranking') };
    return [ranking, repeat, newRun, menu];
  }

  showTeam(teamIds) {
    const pokedex = this.registry.get('pokedex');
    const portraits = createPortraitLoader(this, pokedex.typeChart);
    const { portraitSize, portraitGap, teamY } = LAYOUT;
    const rowWidth = teamIds.length * (portraitSize + portraitGap) - portraitGap;
    const firstX = (VIEW.width - rowWidth) / 2 + portraitSize / 2;
    teamIds.forEach((pokemonId, index) => {
      const x = firstX + index * (portraitSize + portraitGap);
      portraits.request(pokedex.getPokemon(pokemonId), (textureKey) =>
        this.add.image(x, teamY, textureKey).setDisplaySize(portraitSize, portraitSize),
      );
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => portraits.stop());
  }
}
