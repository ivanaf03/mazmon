import Phaser from 'phaser';
import { DOOR_STATES, sidesFromMask } from '../../core/rooms/doors.js';
import { listenNavigation } from '../../platform/input.js';
import { ALL_DOORS_MASK, sideNames } from '../rooms/place.js';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/button.js';
import { fillTemplate } from '../ui/format.js';
import { COLORS, TEXT_STYLES } from '../ui/style.js';

const LAYOUT = {
  titleY: 18,
  firstRowY: 42,
  rowSpacing: 16,
  labelX: 24,
  previousX: 118,
  valueX: 132,
  nextX: 466,
  startY: 228,
  helpY: 254,
};
const DOOR_COMBINATIONS = ALL_DOORS_MASK + 1;
const DOOR_SEPARATOR = ' ';
const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
const LEFT_MIDDLE = [0, 0.5];
const SETUP_KEY = 'testRoomSetup';
const SINGLE_STEP = 1;
const MOVE_SEPARATOR = ' / ';
const FLOOR_SEPARATOR = '-';

export class TestSetup extends Phaser.Scene {
  constructor() {
    super('TestSetup');
  }

  init() {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.text = this.registry.get('text');
    this.roomLayout = this.registry.get('roomLayout');
    this.pokemonList = this.pokedex.allPokemon();
    this.roomIds = [null, ...this.pokedex.allRooms().map((room) => room.id)];
    this.environmentIds = [
      null,
      ...this.pokedex.allEnvironments().map((environment) => environment.id),
    ];
    this.bossIds = [
      null,
      ...this.pokedex
        .allBosses()
        .map((boss) => boss.pokemonId)
        .sort((first, second) => first - second),
    ];
    this.floorIds = this.pokedex.allFloors().map((floor) => floor.id);
    this.setup = { ...this.defaultSetup(), ...this.registry.get(SETUP_KEY) };
  }

  defaultSetup() {
    const { player, enemy } = this.balance;
    return {
      playerId: player.pokemonId,
      enemyId: enemy.pokemonId,
      enemyCount: enemy.count,
      immortal: true,
      roomId: null,
      environmentId: null,
      doorMask: ALL_DOORS_MASK,
      bossId: null,
      bossFloor: 1,
      secondPhase: false,
      immortalPlayer: true,
    };
  }

  create() {
    const text = this.text.testRoom;
    const centerX = this.scale.width / 2;
    this.add.text(centerX, LAYOUT.titleY, text.title, TEXT_STYLES.title).setOrigin(0.5);
    this.rows = this.rowDefinitions().map((definition, index) => this.createRow(definition, index));
    createButton(this, {
      x: centerX,
      y: LAYOUT.startY,
      label: text.start,
      onPress: () => this.start(),
    });
    this.add.text(centerX, LAYOUT.helpY, text.help, TEXT_STYLES.muted).setOrigin(0.5);
    addBackControl(this, {
      ...BACK_POSITION,
      label: this.text.back,
      onBack: () => this.scene.start('Menu'),
    });
    this.listenKeys();
    this.focus(0);
    this.refresh();
  }

  rowDefinitions() {
    const text = this.text.testRoom;
    const { maxEnemies } = this.balance.testRoom;
    return [
      {
        label: text.player,
        change: (step) => this.stepPokemon('playerId', step),
        describe: () => this.describePokemon(this.setup.playerId),
      },
      {
        label: text.enemy,
        change: (step) => this.stepPokemon('enemyId', step),
        describe: () => this.describePokemon(this.setup.enemyId),
      },
      {
        label: text.count,
        change: (step) =>
          this.save({
            enemyCount: Phaser.Math.Wrap(this.setup.enemyCount - 1 + step, 0, maxEnemies) + 1,
          }),
        describe: () => String(this.setup.enemyCount),
      },
      {
        label: text.immortal,
        change: () => this.save({ immortal: !this.setup.immortal }),
        describe: () => (this.setup.immortal ? text.yes : text.no),
      },
      {
        label: text.room,
        change: (step) => this.stepOption('roomId', this.roomIds, step),
        describe: () => this.describeRoom(),
      },
      {
        label: text.environment,
        change: (step) => this.stepOption('environmentId', this.environmentIds, step),
        describe: () => this.describeEnvironment(),
      },
      {
        label: text.doors,
        change: (step) =>
          this.save({
            doorMask: Phaser.Math.Wrap(this.setup.doorMask + step, 0, DOOR_COMBINATIONS),
          }),
        describe: () => this.describeDoors(),
      },
      ...this.bossRowDefinitions(),
    ];
  }

  bossRowDefinitions() {
    const text = this.text.testRoom;
    const describeFlag = (key) => (this.setup[key] ? text.yes : text.no);
    return [
      {
        label: text.boss,
        change: (step) => this.stepOption('bossId', this.bossIds, step),
        describe: () => this.describeBoss(),
      },
      {
        label: text.bossFloor,
        change: (step) => this.stepOption('bossFloor', this.floorIds, step),
        describe: () => String(this.setup.bossFloor),
      },
      {
        label: text.secondPhase,
        change: () => this.save({ secondPhase: !this.setup.secondPhase }),
        describe: () => describeFlag('secondPhase'),
      },
      {
        label: text.immortalPlayer,
        change: () => this.save({ immortalPlayer: !this.setup.immortalPlayer }),
        describe: () => describeFlag('immortalPlayer'),
      },
    ];
  }

  describeBoss() {
    const text = this.text.testRoom;
    if (this.setup.bossId === null) return text.noBoss;
    const pokemon = this.pokedex.getPokemon(this.setup.bossId);
    const { floors } = this.pokedex.getBoss(this.setup.bossId);
    return fillTemplate(text.bossDescription, {
      number: pokemon.id,
      name: pokemon.name,
      floors: floors.join(FLOOR_SEPARATOR),
    });
  }

  stepOption(key, options, step) {
    const next = Phaser.Math.Wrap(options.indexOf(this.setup[key]) + step, 0, options.length);
    this.save({ [key]: options[next] });
  }

  describeRoom() {
    const text = this.text.testRoom;
    if (!this.setup.roomId) return text.anyRoom;
    const room = this.pokedex.getRoom(this.setup.roomId);
    return fillTemplate(text.roomDescription, {
      name: room.name,
      roomClass: text.roomClasses[room.roomClass],
    });
  }

  describeEnvironment() {
    if (this.setup.environmentId) return this.pokedex.getEnvironment(this.setup.environmentId).name;
    const [enemyType] = this.pokedex.getPokemon(this.setup.enemyId).types;
    const { name } = this.pokedex.environmentForType(enemyType);
    return fillTemplate(this.text.testRoom.environmentByEnemy, { name });
  }

  describeDoors() {
    const { doorLetters, wallMark } = this.text.testRoom;
    const sides = sidesFromMask(sideNames(this.roomLayout), this.setup.doorMask);
    return Object.entries(sides)
      .map(([side, state]) => (state === DOOR_STATES.wall ? wallMark : doorLetters[side]))
      .join(DOOR_SEPARATOR);
  }

  createRow(definition, index) {
    const y = LAYOUT.firstRowY + index * LAYOUT.rowSpacing;
    const change = (step) => {
      this.focus(index);
      definition.change(step);
    };
    const label = this.add.text(LAYOUT.labelX, y, definition.label, TEXT_STYLES.body);
    label.setOrigin(...LEFT_MIDDLE);
    createButton(this, { x: LAYOUT.previousX, y, label: '<', onPress: () => change(-SINGLE_STEP) });
    createButton(this, { x: LAYOUT.nextX, y, label: '>', onPress: () => change(SINGLE_STEP) });
    const value = this.add.text(LAYOUT.valueX, y, '', TEXT_STYLES.body).setOrigin(...LEFT_MIDDLE);
    return { ...definition, label, value };
  }

  listenKeys() {
    const stepOf = (event) => (event?.shiftKey ? this.balance.testRoom.largeStep : SINGLE_STEP);
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => this.focus(this.focused - 1),
      down: () => this.focus(this.focused + 1),
      left: (event) => this.rows[this.focused].change(-stepOf(event)),
      right: (event) => this.rows[this.focused].change(stepOf(event)),
      confirm: () => this.start(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  }

  focus(index) {
    this.focused = Phaser.Math.Wrap(index, 0, this.rows.length);
    this.rows.forEach((row, rowIndex) => {
      row.label.setColor(rowIndex === this.focused ? COLORS.highlight : COLORS.text);
    });
  }

  stepPokemon(key, step) {
    const index = this.pokemonList.findIndex((pokemon) => pokemon.id === this.setup[key]);
    const next = Phaser.Math.Wrap(index + step, 0, this.pokemonList.length);
    this.save({ [key]: this.pokemonList[next].id });
  }

  describePokemon(pokemonId) {
    const pokemon = this.pokedex.getPokemon(pokemonId);
    const moves = pokemon.types.map((type) => this.pokedex.attackForType(type).name);
    return fillTemplate(this.text.testRoom.pokemon, {
      number: pokemon.id,
      name: pokemon.name,
      moves: moves.join(MOVE_SEPARATOR),
    });
  }

  save(changes) {
    this.setup = { ...this.setup, ...changes };
    this.registry.set(SETUP_KEY, this.setup);
    this.refresh();
  }

  refresh() {
    this.rows.forEach((row) => row.value.setText(row.describe()));
  }

  start() {
    this.registry.set(SETUP_KEY, this.setup);
    this.scene.start('Dungeon', { testRoom: this.setup });
  }
}
