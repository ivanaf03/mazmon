import Phaser from 'phaser';
import { isStunned, speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createRandom } from '../../core/random/rng.js';
import { createInput, listenNavigation } from '../../platform/input.js';
import { loadPokemonSprites, releaseUnusedSprites } from '../assets/pokemonSprites.js';
import { createAttackSystem } from '../attacks/attackSystem.js';
import { createAttackController } from '../combat/attackController.js';
import { createCombatRules, createTypeColors } from '../combat/combatRules.js';
import { createCombatSystem } from '../combat/combatSystem.js';
import { createFighters } from '../combat/fighters.js';
import { spawnRoomFighters } from '../combat/roomSpawns.js';
import { createHitFeedback } from '../effects/hitFeedback.js';
import { createStatusTextures } from '../effects/statusIcons.js';
import { createDoors } from '../rooms/doors.js';
import { createNavigator, feetOf } from '../rooms/navigator.js';
import { ALL_DOORS_MASK, choosePlace } from '../rooms/place.js';
import { createRoom, loadRoom } from '../rooms/roomLoader.js';
import { createTerrain } from '../rooms/terrain.js';
import { addBackControl } from '../ui/backControl.js';
import { createDpsReadout } from '../ui/dpsReadout.js';
import { TEXT_STYLES } from '../ui/style.js';

const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
const DPS_POSITION = { x: 476, y: 0 };
const HELP_POSITION = { x: 476, y: 270, origin: [1, 1] };
const COMBAT_CHANNEL = 'combat';
const ROOM_CHANNEL = 'room';
const SPAWN_CHANNEL = 'spawns';

export class Dungeon extends Phaser.Scene {
  constructor() {
    super('Dungeon');
  }

  init(data) {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.roomLayout = this.registry.get('roomLayout');
    this.text = this.registry.get('text');
    this.testRoom = data?.testRoom ?? null;
    this.dpsReadout = null;
    this.setup = this.testRoom ?? this.defaultSetup();
    this.random = createRandom(Date.now());
  }

  defaultSetup() {
    const { player, enemy } = this.balance;
    return {
      playerId: player.pokemonId,
      enemyId: enemy.pokemonId,
      enemyCount: enemy.count,
      immortal: false,
      roomId: null,
      environmentId: null,
      doorMask: ALL_DOORS_MASK,
    };
  }

  preload() {
    this.roster = {
      player: this.pokedex.getPokemon(this.setup.playerId),
      enemy: this.pokedex.getPokemon(this.setup.enemyId),
    };
    const pokemonList = Object.values(this.roster);
    releaseUnusedSprites(this, pokemonList);
    loadPokemonSprites(this, pokemonList, {
      typeChart: this.pokedex.typeChart,
      fallbackSize: this.balance.actor.fallbackSpriteSize,
    });
    const context = { pokedex: this.pokedex, layout: this.roomLayout, setup: this.setup };
    this.place = choosePlace(context, this.random.channel(ROOM_CHANNEL));
    loadRoom(this, this.place);
  }

  create() {
    this.room = createRoom(this, { ...this.place, layout: this.roomLayout });
    this.terrain = createTerrain(this.room);
    this.navigator = createNavigator(this.room, this.terrain, this.balance.navigation);
    this.controls = createInput(this.input);
    this.createCombat();
    this.spawnFighters();
    this.createDoors();
    this.createInterface();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.combat.destroy());
  }

  update(time, delta) {
    this.navigator.update(delta, feetOf(this.player.actor));
    this.attacks.update(delta);
    this.combat.update(delta);
    for (const fighter of this.fighters.living()) this.driveFighter(fighter, time);
    this.dpsReadout?.update(time);
  }

  createCombat() {
    const { balance, pokedex } = this;
    const { hurtRadius } = balance.actor;
    const colorOf = createTypeColors(pokedex.typeChart);
    this.fighters = createFighters();
    this.attacks = createAttackSystem(this, {
      visuals: balance.attackVisuals,
      hurtRadius,
      terrain: this.terrain,
      colorOf,
      foesOf: (fighter) => this.fighters.foesOf(fighter),
      strike: (...hit) => this.combat.strike(...hit),
      hurt: (...hurt) => this.combat.hurt(...hurt),
    });
    const { flashes } = this.attacks;
    this.combat = createCombatSystem(this, {
      fighters: this.fighters,
      rules: createCombatRules(balance, pokedex.typeChart),
      roll: this.random.channel(COMBAT_CHANNEL),
      feedback: createHitFeedback(this, { config: balance.feedback, flashes, hurtRadius }),
      colorOf,
      flashes,
      visuals: balance.attackVisuals,
      onDefeat: (fighter) => this.onDefeat(fighter),
    });
    this.controller = createAttackController({
      attacks: this.attacks,
      events: this.combat.events,
      warningMs: balance.enemy.warningMs,
    });
    createStatusTextures(this, balance.feedback.statusColors);
  }

  spawnFighters() {
    const { balance, setup } = this;
    const { player } = spawnRoomFighters(this, {
      balance,
      pokedex: this.pokedex,
      fighters: this.fighters,
      roster: this.roster,
      room: this.room,
      layout: this.roomLayout,
      sides: this.place.sides,
      controls: this.controls,
      camera: this.cameras.main,
      navigator: this.navigator,
      immortal: setup.immortal,
      enemyCount: setup.enemyCount,
      roll: this.random.channel(SPAWN_CHANNEL),
      onContact: (enemy, target) => this.combat.touch(enemy, target, balance.enemy.contactPower),
    });
    this.player = player;
  }

  createDoors() {
    const doors = createDoors(this.room, { layout: this.roomLayout, sides: this.place.sides });
    doors.lock(this.fighters.team('enemy').length > 0);
    this.combat.events.on(COMBAT_EVENTS.roomCleared, () => doors.lock(false));
  }

  speedOf(fighter) {
    const { speed, statuses } = fighter.combatant;
    if (fighter.warning || isStunned(statuses)) return 0;
    return speed * speedMultiplierOf(statuses);
  }

  driveFighter(fighter, now) {
    const intent = fighter.actor.act(now, this.speedOf(fighter));
    if (fighter.aimsLive) fighter.aim = intent.aim;
    intent.attacks.forEach((wanted, slotIndex) => {
      if (wanted) this.controller.request(fighter, slotIndex, intent.aim, now);
    });
    this.controller.update(fighter, now);
    fighter.icons.update(fighter.actor, fighter.combatant.statuses);
  }

  onDefeat(fighter) {
    fighter.actor.defeat();
    fighter.icons.hide();
    if (fighter === this.player) {
      this.scene.restart();
      return;
    }
    if (this.fighters.team('enemy').length === 0) this.combat.events.emit(COMBAT_EVENTS.roomCleared, {});
  }

  createInterface() {
    const target = this.testRoom ? 'TestSetup' : 'Menu';
    addBackControl(this, {
      ...BACK_POSITION,
      label: this.text.back,
      onBack: () => this.scene.start(target),
    });
    if (this.testRoom) this.createTestInterface();
  }

  createTestInterface() {
    const text = this.text.testRoom;
    this.dpsReadout = createDpsReadout(this, {
      events: this.combat.events,
      position: DPS_POSITION,
      template: text.dps,
      windowMs: this.balance.testRoom.dpsWindowMs,
    });
    this.add
      .text(HELP_POSITION.x, HELP_POSITION.y, text.roomHelp, TEXT_STYLES.muted)
      .setOrigin(...HELP_POSITION.origin);
    const stopListening = listenNavigation(this.input.keyboard, {
      restart: () => this.scene.restart(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
  }
}
