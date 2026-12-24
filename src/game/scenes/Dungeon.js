import Phaser from 'phaser';
import { isStunned, speedMultiplierOf } from '../../core/combat/effects/statuses.js';
import { ringPositions } from '../../core/movement/formation.js';
import { createRandom } from '../../core/random/rng.js';
import { createInput, listenNavigation } from '../../platform/input.js';
import { enemyBehavior } from '../actors/behaviors/enemyBehavior.js';
import { playerControl } from '../actors/behaviors/playerControl.js';
import { loadPokemonSprites, releaseUnusedSprites } from '../assets/pokemonSprites.js';
import { createAttackSystem } from '../attacks/attackSystem.js';
import { createAttackController } from '../combat/attackController.js';
import { createCombatRules, createTypeColors } from '../combat/combatRules.js';
import { createCombatSystem } from '../combat/combatSystem.js';
import { createFighters } from '../combat/fighters.js';
import { spawnFighter } from '../combat/spawn.js';
import { createHitFeedback } from '../effects/hitFeedback.js';
import { createStatusTextures } from '../effects/statusIcons.js';
import { createRoom } from '../rooms/arena.js';
import { addBackControl } from '../ui/backControl.js';
import { createDpsReadout } from '../ui/dpsReadout.js';
import { TEXT_STYLES } from '../ui/style.js';

const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };
const DPS_POSITION = { x: 476, y: 0 };
const HELP_POSITION = { x: 476, y: 270, origin: [1, 1] };
const COMBAT_CHANNEL = 'combat';

export class Dungeon extends Phaser.Scene {
  constructor() {
    super('Dungeon');
  }

  init(data) {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
    this.text = this.registry.get('text');
    this.testRoom = data?.testRoom ?? null;
    this.dpsReadout = null;
    this.setup = this.testRoom ?? this.defaultSetup();
  }

  defaultSetup() {
    const { player, enemy } = this.balance;
    return {
      playerId: player.pokemonId,
      enemyId: enemy.pokemonId,
      enemyCount: enemy.count,
      immortal: false,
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
  }

  create() {
    this.walls = createRoom(this, this.balance.room);
    this.controls = createInput(this.input);
    this.createCombat();
    this.spawnPlayer();
    this.spawnEnemies();
    this.createInterface();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.combat.destroy());
  }

  update(time, delta) {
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
      walls: this.walls,
      colorOf,
      foesOf: (fighter) => this.fighters.foesOf(fighter),
      strike: (...hit) => this.combat.strike(...hit),
      hurt: (...hurt) => this.combat.hurt(...hurt),
    });
    const { flashes } = this.attacks;
    this.combat = createCombatSystem(this, {
      fighters: this.fighters,
      rules: createCombatRules(balance, pokedex.typeChart),
      roll: createRandom(Date.now()).channel(COMBAT_CHANNEL),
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

  spawnContext() {
    return { balance: this.balance, pokedex: this.pokedex, fighters: this.fighters };
  }

  spawnPlayer() {
    const { width, height } = this.scale;
    const { player } = this.balance;
    const spec = {
      pokemon: this.roster.player,
      team: 'player',
      position: { x: width / 2, y: height / 2 },
      behaviorFor: () => playerControl(this.controls, this.cameras.main),
      cooldownMultiplier: 1,
      invulnerabilityMs: player.invulnerabilityMs,
      knockback: player.knockback,
      aimsLive: true,
      warns: false,
      shakesCamera: true,
    };
    this.player = spawnFighter(this, spec, this.spawnContext());
    this.physics.add.collider(this.player.actor, this.walls);
  }

  enemySpec(position) {
    const { enemy, actor } = this.balance;
    return {
      pokemon: this.roster.enemy,
      team: 'enemy',
      position,
      behaviorFor: (slots) =>
        enemyBehavior(this.player.actor, slots, { ...enemy, hurtRadius: actor.hurtRadius }),
      cooldownMultiplier: enemy.cooldownMultiplier,
      immortal: this.setup.immortal,
      knockback: enemy.knockback,
      aimsLive: false,
      warns: true,
      shakesCamera: false,
    };
  }

  spawnEnemies() {
    const { width, height } = this.scale;
    const { enemy } = this.balance;
    const center = { x: width / 2, y: height / 2 };
    const positions = ringPositions(center, this.setup.enemyCount, enemy.spawnRing);
    const enemies = positions.map((position) =>
      spawnFighter(this, this.enemySpec(position), this.spawnContext()),
    );
    const enemyActors = this.add.group(enemies.map((fighter) => fighter.actor));
    this.physics.add.collider(enemyActors, this.walls);
    this.physics.add.collider(enemyActors);
    this.physics.add.collider(this.player.actor, enemyActors, (playerActor, enemyActor) =>
      this.combat.touch(this.fighters.get(enemyActor.fighterId), this.player, enemy.contactPower),
    );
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
    if (fighter === this.player) this.scene.restart();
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
