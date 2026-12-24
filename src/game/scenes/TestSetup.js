import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { addBackControl } from '../ui/backControl.js';
import { createButton } from '../ui/button.js';
import { fillTemplate } from '../ui/format.js';
import { COLORS, TEXT_STYLES } from '../ui/style.js';

const LAYOUT = {
  titleY: 28,
  firstRowY: 74,
  rowSpacing: 24,
  labelX: 24,
  previousX: 118,
  valueX: 132,
  nextX: 466,
  startY: 186,
  helpY: 244,
};
const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
const LEFT_MIDDLE = [0, 0.5];
const SETUP_KEY = 'testRoomSetup';
const SINGLE_STEP = 1;
const MOVE_SEPARATOR = ' / ';

export class TestSetup extends Phaser.Scene {
  constructor() {
    super('TestSetup');
  }

  init() {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.text = this.registry.get('text');
    this.pokemonList = this.pokedex.allPokemon();
    this.setup = this.registry.get(SETUP_KEY) ?? this.defaultSetup();
  }

  defaultSetup() {
    const { player, enemy } = this.balance;
    return {
      playerId: player.pokemonId,
      enemyId: enemy.pokemonId,
      enemyCount: enemy.count,
      immortal: true,
    };
  }

  create() {
    const text = this.text.testRoom;
    const centerX = this.scale.width / 2;
    this.add.text(centerX, LAYOUT.titleY, text.title, TEXT_STYLES.title).setOrigin(0.5);
    this.rows = this.rowDefinitions().map((definition, index) => this.createRow(definition, index));
    createButton(this, { x: centerX, y: LAYOUT.startY, label: text.start, onPress: () => this.start() });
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
          this.save({ enemyCount: Phaser.Math.Wrap(this.setup.enemyCount - 1 + step, 0, maxEnemies) + 1 }),
        describe: () => String(this.setup.enemyCount),
      },
      {
        label: text.immortal,
        change: () => this.save({ immortal: !this.setup.immortal }),
        describe: () => (this.setup.immortal ? text.yes : text.no),
      },
    ];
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
