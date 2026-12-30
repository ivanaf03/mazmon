import Phaser from 'phaser';
import { watchTouching } from '../../platform/touchMode.js';
import { createPortraitLoader } from '../assets/portraits.js';
import { RUN_CLOCK_KEY } from '../run/runClock.js';
import { HUD_EVENTS, HUD_KEYS, HUD_SCENE } from '../run/hudReport.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { createAttackBar } from '../ui/attackBar.js';
import { createFloorStrip } from '../ui/floorStrip.js';
import { createFullMap } from '../ui/fullMap.js';
import { createMinimap } from '../ui/minimap.js';
import { SETTINGS_KEY } from '../ui/settingsStore.js';
import { drawNotice } from '../ui/notice.js';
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
    this.minimap = createMinimap(this, this.registry.get('roomLayout'));
    this.floorStrip = createFloorStrip(this, { text: this.text });
    this.portraits = createPortraitLoader(this, pokedex.typeChart);
    this.teamPanel = createTeamPanel(this, {
      x: MARGIN,
      y: TEAM_PANEL_TOP,
      slotCount: balance.team.maxSize,
      portraits: this.portraits,
      pokedex,
      text,
      onSwap: (move) => this.events.emit(HUD_EVENTS.swapMembers, move),
      onSwitch: (index) => this.events.emit(HUD_EVENTS.switchLeader, index),
      onToggleStats: () => this.events.emit(HUD_EVENTS.toggleStats),
    });
    this.registry.set({ [HUD_KEYS.statsOpen]: false, [HUD_KEYS.pointerTaken]: false });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer, currentlyOver) =>
      this.registry.set(HUD_KEYS.pointerTaken, currentlyOver.length > 0),
    );
    this.map = createFullMap(this, { text: this.text.map, portraits: this.portraits });
    this.attackBar = createAttackBar(this, pokedex);
    this.strip = createStatusStrip(this, { text: this.text });
    this.follow(HUD_KEYS.room, (value) => this.drawRoom(value));
    this.follow(HUD_KEYS.team, (value) => this.drawTeam(value));
    this.follow(HUD_KEYS.moves, (value) => this.attackBar.draw(value));
    this.follow(HUD_KEYS.bag, (value) => this.floorStrip.showBag(value));
    this.follow(HUD_KEYS.waves, (value) => this.strip.showWaves(value));
    this.follow(HUD_KEYS.mapOpen, (value) => this.showMap(value));
    this.follow(HUD_KEYS.statsOpen, (value) => this.showStats(value));
    this.follow(HUD_KEYS.attackSlot, (value) => this.attackBar.choose(value));
    this.listen(SETTINGS_KEY, () => this.refreshKeys());
    const stopWatching = watchTouching(() => this.refreshKeys());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopWatching);
    this.listen(HUD_KEYS.covered, (value) => this.minimap.setCovered(value));
    this.registry.set(HUD_KEYS.notice, null);
    this.listen(HUD_KEYS.notice, (message) => drawNotice(this, message));
    this.registry.set(HUD_KEYS.coins, availableCoins(this.registry.get('collection').wallet));
    this.follow(HUD_KEYS.coins, (value) => this.floorStrip.showCoins(value));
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

  showMap(value) {
    const isOpen = value === true;
    this.minimap.setMapOpen(isOpen);
    this.floorStrip.setMapOpen(isOpen);
    this.map.setOpen(isOpen);
  }

  showStats(value) {
    const isOpen = value === true;
    this.teamPanel.setStatsOpen(isOpen);
    this.floorStrip.setStatsOpen(isOpen);
  }

  refreshKeys() {
    this.attackBar.refresh();
    this.teamPanel.refreshKeys();
    this.floorStrip.refreshKeys();
    this.map.refreshKeys();
  }

  drawRoom(room) {
    if (!room) return;
    this.map.draw(room);
    this.minimap.draw(room);
    this.floorStrip.draw(room);
  }
}
