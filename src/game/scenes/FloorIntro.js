import Phaser from 'phaser';
import { isMemberDefeated } from '../../core/run/team.js';
import { listenNavigation } from '../../platform/input.js';
import { biomeTextureKey, queueBiomeTiles } from '../assets/biomeTiles.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { fillTemplate } from '../ui/format.js';
import { createBar } from '../ui/kit/bar.js';
import { createButton } from '../ui/kit/button.js';
import { createPanel } from '../ui/kit/panel.js';
import { goTo } from '../ui/sceneTransition.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const LAYOUT = {
  titleY: 8,
  environmentY: 48,
  previewY: 64,
  previewScale: 2,
  teamTitleY: 100,
  teamY: 132,
  portraitSize: 28,
  portraitGap: 8,
  barHeight: 3,
  newsTitleY: 160,
  newsY: 175,
  lineSpacing: -3,
  buttonY: 254,
  buttonWidth: 160,
  panel: { x: 16, y: 40, width: 448, height: 196 },
};
const PREVIEW_PIECES = [0, 4, 24, 26, 25, 29, 28, 16];
const CENTER = 0.5;

export class FloorIntro extends Phaser.Scene {
  constructor() {
    super('FloorIntro');
  }

  init(session) {
    this.session = session;
    this.pokedex = this.registry.get('pokedex');
    this.text = this.registry.get('text');
    this.level = this.pokedex.allFloors()[session.run.floor - 1];
    this.environment = this.pokedex.getEnvironment(this.level.environment);
  }

  preload() {
    queueBiomeTiles(this, [this.environment], this.registry.get('roomLayout').tileSize);
  }

  create() {
    const text = this.text.floorIntro;
    const centerX = VIEW.width / 2;
    const total = this.pokedex.allFloors().length;
    createPanel(this, LAYOUT.panel);
    this.add
      .text(
        centerX,
        LAYOUT.titleY,
        fillTemplate(text.title, { floor: this.level.id, total }),
        TEXT_STYLES.title,
      )
      .setOrigin(CENTER, 0);
    this.addEnvironment(text);
    this.addTeam(text);
    this.addNews(text);
    const proceed = () => goTo(this, 'Dungeon', this.session);
    createButton(this, {
      x: centerX,
      y: LAYOUT.buttonY,
      width: LAYOUT.buttonWidth,
      label: text.continue,
      onPress: proceed,
    });
    const stop = listenNavigation(this.input.keyboard, { confirm: proceed });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }

  addEnvironment(text) {
    const centerX = VIEW.width / 2;
    const name = fillTemplate(text.environment, { name: this.environment.name });
    this.add.text(centerX, LAYOUT.environmentY, name, TEXT_STYLES.muted).setOrigin(CENTER, 0);
    const tileSize = this.registry.get('roomLayout').tileSize * LAYOUT.previewScale;
    const firstX = centerX - (PREVIEW_PIECES.length * tileSize) / 2;
    PREVIEW_PIECES.forEach((piece, index) =>
      this.add
        .image(firstX + index * tileSize, LAYOUT.previewY, biomeTextureKey(this.environment), piece)
        .setOrigin(0)
        .setScale(LAYOUT.previewScale),
    );
  }

  addTeam(text) {
    const centerX = VIEW.width / 2;
    this.add.text(centerX, LAYOUT.teamTitleY, text.team, TEXT_STYLES.accent).setOrigin(CENTER, 0);
    const { members } = this.session.run.team;
    const portraits = createPortraitLoader(this, this.pokedex.typeChart);
    const { portraitSize, portraitGap, teamY, barHeight } = LAYOUT;
    const rowWidth = members.length * (portraitSize + portraitGap) - portraitGap;
    const firstX = centerX - rowWidth / 2;
    members.forEach((member, index) => {
      const x = firstX + index * (portraitSize + portraitGap);
      const defeated = isMemberDefeated(member);
      portraits.request(this.pokedex.getPokemon(member.pokemonId), (textureKey) => {
        const image = this.add.image(x, teamY, textureKey).setOrigin(0, CENTER);
        image
          .setDisplaySize(portraitSize, portraitSize)
          .setAlpha(defeated ? FILLS.team.defeated.alpha : 1);
      });
      const bar = createBar(this, {
        x,
        y: teamY + portraitSize / 2 + SPACING.tiny,
        width: portraitSize,
        height: barHeight,
        fill: FILLS.barFill,
      });
      bar.setValue(member.health.current / member.health.max);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => portraits.stop());
  }

  newsLines(text) {
    const finale = this.level.boss.count > 1 ? text.finale.double : text.finale.single;
    const rooms = fillTemplate(text.rooms, { rooms: this.level.rooms });
    return [`${rooms} ${finale}`, ...this.level.news.map((key) => text.news[key])];
  }

  addNews(text) {
    const left = LAYOUT.panel.x + SPACING.wide;
    this.add.text(left, LAYOUT.newsTitleY, text.next, TEXT_STYLES.accent);
    const news = this.newsLines(text).map((line) => `- ${line}`);
    this.add.text(left, LAYOUT.newsY, news, {
      ...TEXT_STYLES.body,
      lineSpacing: LAYOUT.lineSpacing,
      wordWrap: { width: LAYOUT.panel.width - SPACING.wide * 2 },
    });
  }
}
