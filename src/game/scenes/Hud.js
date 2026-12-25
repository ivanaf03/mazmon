import Phaser from 'phaser';
import { createPortraitLoader } from '../assets/portraits.js';
import { RUN_CLOCK_KEY } from '../run/runClock.js';
import { HUD_KEYS, HUD_SCENE } from '../run/runFlow.js';
import { fillTemplate } from '../ui/format.js';
import { drawMinimap, minimapSize } from '../ui/minimap.js';
import { SIDE_PANEL_WIDTH, TEXT_STYLES } from '../ui/theme.js';
import { watchStorageWarning } from '../ui/storageWarning.js';
import { createTeamPanel } from '../ui/teamPanel.js';
import { VIEW } from '../ui/viewport.js';

const MARGIN = 2;
const TEAM_PANEL_TOP = 14;

export class Hud extends Phaser.Scene {
  constructor() {
    super(HUD_SCENE);
  }

  create() {
    const pokedex = this.registry.get('pokedex');
    const balance = this.registry.get('balance');
    const text = this.registry.get('text');
    this.text = text.run;
    const titleX = SIDE_PANEL_WIDTH + (VIEW.width - SIDE_PANEL_WIDTH) / 2;
    this.title = this.add.text(titleX, 0, '', TEXT_STYLES.body).setOrigin(0.5, 0);
    this.minimap = this.add.graphics();
    this.portraits = createPortraitLoader(this, pokedex.typeChart);
    this.teamPanel = createTeamPanel(this, {
      x: MARGIN,
      y: TEAM_PANEL_TOP,
      slotCount: balance.team.maxSize,
      portraits: this.portraits,
      pokedex,
      text: this.text,
    });
    this.drawRoom(this.registry.get(HUD_KEYS.room));
    this.teamPanel.draw(this.registry.get(HUD_KEYS.team) ?? null);
    this.listen(HUD_KEYS.room, (value) => this.drawRoom(value));
    this.listen(HUD_KEYS.team, (value) => this.teamPanel.draw(value));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.portraits.stop());
    watchStorageWarning(this, text.storageUnavailable);
  }

  update() {
    const clock = this.registry.get(RUN_CLOCK_KEY);
    if (clock) this.teamPanel.updateCooldowns(clock.now());
  }

  listen(key, draw) {
    const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + key;
    const handler = (parent, value) => draw(value);
    this.registry.events.on(eventName, handler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.registry.events.off(eventName, handler),
    );
  }

  drawRoom(room) {
    if (!room) return;
    const floor = fillTemplate(this.text.floor, { floor: room.floor });
    this.title.setText(fillTemplate(this.text.title, { floor, room: room.name }));
    const origin = { x: MARGIN, y: VIEW.height - MARGIN - minimapSize(room.grid).height };
    drawMinimap(this.minimap, room, origin);
  }
}
