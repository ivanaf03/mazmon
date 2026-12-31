import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { teamView } from '../run/teamView.js';
import { fillTemplate } from '../ui/format.js';
import { addWall } from '../ui/kit/backdrop.js';
import { createHangingBoard } from '../ui/kit/board.js';
import { createButton } from '../ui/kit/button.js';
import { goTo } from '../ui/sceneTransition.js';
import { TEAM_ROSTER_WIDTH, createTeamRoster } from '../ui/teamRoster.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { SCREEN } from '../ui/viewport.js';

const LAYOUT = { rosterX: SPACING.large, titleY: 130, teamTitleY: 168, buttonY: 212 };
const BOARD = { y: 112, width: 236, height: 126 };
const BUTTON_WIDTH = 160;
const CENTER = 0.5;

export class FloorIntro extends Phaser.Scene {
  constructor() {
    super('FloorIntro');
    this.fullScreen = true;
  }

  init(session) {
    this.session = session;
    this.pokedex = this.registry.get('pokedex');
    this.text = this.registry.get('text');
  }

  create() {
    addWall(this);
    this.addTeam();
    this.addHeading();
  }

  addTeam() {
    const { run, plan } = this.session;
    const portraits = createPortraitLoader(this, this.pokedex.typeChart);
    const context = {
      bag: run.bag,
      cap: plan.levels.boss,
      pokedex: this.pokedex,
      balance: this.registry.get('balance'),
    };
    createTeamRoster(this, {
      x: LAYOUT.rosterX,
      centerY: SCREEN.height / 2,
      team: teamView(run.team, context),
      pokedex: this.pokedex,
      portraits,
      text: this.text,
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => portraits.stop());
  }

  addHeading() {
    const text = this.text.floorIntro;
    const rosterRight = LAYOUT.rosterX + TEAM_ROSTER_WIDTH;
    const centerX = (rosterRight + SCREEN.width) / 2;
    const floor = this.session.run.floor;
    const title = fillTemplate(text.title, { floor, total: this.pokedex.allFloors().length });
    createHangingBoard(this, { ...BOARD, x: centerX - BOARD.width / 2 });
    this.add.text(centerX, LAYOUT.titleY, title, TEXT_STYLES.title).setOrigin(CENTER, 0);
    this.add.text(centerX, LAYOUT.teamTitleY, text.team, TEXT_STYLES.accent).setOrigin(CENTER, 0);
    const proceed = () => goTo(this, 'Dungeon', this.session);
    createButton(this, {
      x: centerX,
      y: LAYOUT.buttonY,
      width: BUTTON_WIDTH,
      label: text.continue,
      primary: true,
      onPress: proceed,
    });
    const stop = listenNavigation(this.input.keyboard, { confirm: proceed });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
  }
}
