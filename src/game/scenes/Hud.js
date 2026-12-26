import Phaser from 'phaser';
import { createPortraitLoader } from '../assets/portraits.js';
import { RUN_CLOCK_KEY } from '../run/runClock.js';
import { HUD_KEYS, HUD_SCENE } from '../run/hudReport.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { createAttackBar } from '../ui/attackBar.js';
import { createFloorBadge } from '../ui/floorBadge.js';
import { fillTemplate } from '../ui/format.js';
import { createFullMap } from '../ui/fullMap.js';
import { createStatusStrip } from '../ui/statusStrip.js';
import { watchStorageWarning } from '../ui/storageWarning.js';
import { createTeamPanel } from '../ui/teamPanel.js';

const MARGIN = 2;
const TEAM_PANEL_TOP = 14;

export class Hud extends Phaser.Scene {
  constructor() {
    super(HUD_SCENE);
    this.fullScreen = true;
  }

  create() {
    const pokedex = this.registry.get('pokedex');
    this.pokedex = pokedex;
    const balance = this.registry.get('balance');
    const text = this.registry.get('text');
    this.text = text.run;
    this.badge = createFloorBadge(this, this.registry.get('roomLayout'));
    this.portraits = createPortraitLoader(this, pokedex.typeChart);
    this.teamPanel = createTeamPanel(this, {
      x: MARGIN,
      y: TEAM_PANEL_TOP,
      slotCount: balance.team.maxSize,
      portraits: this.portraits,
      pokedex,
      text,
    });
    this.map = createFullMap(this, { text: this.text.map, portraits: this.portraits });
    this.attackBar = createAttackBar(this, pokedex);
    this.strip = createStatusStrip(this, { text: this.text });
    this.follow(HUD_KEYS.room, (value) => this.drawRoom(value));
    this.follow(HUD_KEYS.team, (value) => this.drawTeam(value));
    this.follow(HUD_KEYS.moves, (value) => this.attackBar.draw(value));
    this.follow(HUD_KEYS.waves, (value) => this.strip.showWaves(value));
    this.follow(HUD_KEYS.mapOpen, (value) => this.showMap(value));
    this.listen(HUD_KEYS.covered, (value) => this.badge.setCovered(value));
    const showCoins = (coins) => this.badge.showCoins(fillTemplate(this.text.coins, { coins }));
    showCoins(availableCoins(this.registry.get('collection').wallet));
    this.listen(HUD_KEYS.coins, showCoins);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.portraits.stop());
    watchStorageWarning(this, text.storageUnavailable);
  }

  update() {
    const clock = this.registry.get(RUN_CLOCK_KEY);
    if (!clock) return;
    const now = clock.now();
    this.teamPanel.updateCooldowns(now);
    this.attackBar.update(now);
    this.strip.showTime(now);
  }

  follow(key, draw) {
    draw(this.registry.get(key) ?? null);
    this.listen(key, draw);
  }

  listen(key, draw) {
    const eventName = Phaser.Data.Events.CHANGE_DATA_KEY + key;
    const handler = (parent, value) => draw(value);
    this.registry.events.on(eventName, handler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.registry.events.off(eventName, handler),
    );
  }

  drawTeam(team) {
    this.teamPanel.draw(team);
    if (team) this.map.showLeader(this.pokedex.getPokemon(team.members[team.leader].pokemonId));
  }

  showMap(isOpen) {
    this.badge.setMapOpen(isOpen === true);
    this.map.setOpen(isOpen === true);
  }

  drawRoom(room) {
    if (!room) return;
    this.map.draw(room);
    const floor = fillTemplate(this.text.floor, { floor: room.floor });
    this.badge.draw(room, fillTemplate(this.text.title, { floor, room: room.name }));
  }
}
