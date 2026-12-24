import Phaser from 'phaser';
import { createCombatant } from '../../core/combat/combatant.js';
import { createCooldown, isCooldownReady, startCooldown } from '../../core/combat/cooldown.js';
import { calculateDamage } from '../../core/combat/damage.js';
import { isDead, takeDamage, takeHit } from '../../core/combat/health.js';
import { createInput } from '../../platform/input.js';
import { Actor } from '../actors/Actor.js';
import { chase } from '../actors/behaviors/chase.js';
import { playerControl } from '../actors/behaviors/playerControl.js';
import {
  loadPokemonSprites,
  releaseUnusedSprites,
  textureKeyFor,
} from '../assets/pokemonSprites.js';
import {
  createProjectilePool,
  deactivateProjectile,
  findProjectileHit,
  fireProjectile,
} from '../attacks/projectile.js';
import { shakeCamera } from '../effects/hitFeedback.js';
import { addBackControl } from '../ui/backControl.js';

const BACK_POSITION = { x: 4, y: 0, origin: [0, 0] };

function createWallShapes(room, gameWidth, gameHeight) {
  const { width, height, wallThickness } = room;
  const centerX = gameWidth / 2;
  const centerY = gameHeight / 2;
  const offsetX = (width + wallThickness) / 2;
  const offsetY = (height + wallThickness) / 2;
  const fullWidth = width + wallThickness * 2;

  return [
    { x: centerX, y: centerY - offsetY, width: fullWidth, height: wallThickness },
    { x: centerX, y: centerY + offsetY, width: fullWidth, height: wallThickness },
    { x: centerX - offsetX, y: centerY, width: wallThickness, height },
    { x: centerX + offsetX, y: centerY, width: wallThickness, height },
  ];
}

export class Dungeon extends Phaser.Scene {
  constructor() {
    super('Dungeon');
  }

  init() {
    this.balance = this.registry.get('balance');
    this.pokedex = this.registry.get('pokedex');
  }

  preload() {
    const { player, enemy, actor } = this.balance;
    this.roster = {
      player: this.pokedex.getPokemon(player.pokemonId),
      enemy: this.pokedex.getPokemon(enemy.pokemonId),
    };
    const pokemonList = Object.values(this.roster);
    releaseUnusedSprites(this, pokemonList);
    loadPokemonSprites(this, pokemonList, {
      typeChart: this.pokedex.typeChart,
      fallbackSize: actor.fallbackSpriteSize,
    });
  }

  create() {
    this.createFloor();
    this.createWalls();
    this.createCombatants();
    this.controls = createInput(this.input);
    this.createPlayer();
    this.createProjectiles();
    this.createEnemy();
    this.fireCooldown = createCooldown();
    this.createBackControl();
  }

  createBackControl() {
    addBackControl(this, {
      ...BACK_POSITION,
      label: this.registry.get('text').back,
      onBack: () => this.scene.start('Menu'),
    });
  }

  update() {
    const now = this.time.now;
    const intent = this.player.act(now, this.combatants.player.speed);
    if (intent.attack) this.tryFire(intent.aim, now);
    if (!this.enemy.active) return;
    this.enemy.act(now, this.combatants.enemy.speed);
    this.checkProjectileHits();
  }

  checkProjectileHits() {
    const { hurtRadius } = this.balance.actor;
    const projectile = findProjectileHit(this.projectiles, this.enemy, hurtRadius);
    if (projectile) this.onEnemyHit(projectile);
  }

  createCombatants() {
    const { formulas } = this.balance;
    this.combatants = {
      player: createCombatant({ pokemon: this.roster.player, role: 'player' }, formulas),
      enemy: createCombatant({ pokemon: this.roster.enemy, role: 'enemy' }, formulas),
    };
  }

  spawnActor(role, position, behavior) {
    return new Actor(this, {
      ...position,
      textureKey: textureKeyFor(this.roster[role].id),
      behavior,
      feet: this.balance.actor.feet,
    });
  }

  createPlayer() {
    const { width, height } = this.scale;
    const behavior = playerControl(this.controls, this.cameras.main);
    this.player = this.spawnActor('player', { x: width / 2, y: height / 2 }, behavior);
    this.physics.add.collider(this.player, this.walls);
  }

  createEnemy() {
    const { width, height } = this.scale;
    const { spawnOffsetX, spawnOffsetY } = this.balance.enemy;
    const position = { x: width / 2 + spawnOffsetX, y: height / 2 + spawnOffsetY };
    this.enemy = this.spawnActor('enemy', position, chase(this.player));
    this.physics.add.collider(this.enemy, this.walls);
    this.physics.add.collider(this.player, this.enemy, () => this.onPlayerTouched());
  }

  damageFrom(attacker, power) {
    return calculateDamage(
      { power, attack: this.combatants[attacker].attack },
      this.balance.formulas,
    );
  }

  onEnemyHit(projectile) {
    const { enemy, feedback, projectile: projectileConfig } = this.balance;
    deactivateProjectile(projectile);
    const damage = this.damageFrom('player', projectileConfig.power);
    const health = takeDamage(this.combatants.enemy.health, damage);
    this.combatants.enemy = { ...this.combatants.enemy, health };
    if (isDead(health)) {
      this.enemy.defeat();
      return;
    }
    this.enemy.flash(feedback);
    this.enemy.knockBack(projectile, enemy.knockback, this.time.now);
  }

  onPlayerTouched() {
    const { enemy, player, feedback } = this.balance;
    const now = this.time.now;
    const damage = this.damageFrom('enemy', enemy.contactPower);
    const hit = takeHit(this.combatants.player.health, damage, now, player.invulnerabilityMs);
    this.combatants.player = { ...this.combatants.player, health: hit.health };
    if (!hit.landed) return;
    if (isDead(hit.health)) {
      this.scene.restart();
      return;
    }
    this.player.flash(feedback);
    this.player.knockBack(this.enemy, player.knockback, now);
    shakeCamera(this, feedback);
  }

  createProjectiles() {
    this.projectiles = createProjectilePool(this, this.balance.projectile);
    this.physics.add.overlap(this.projectiles, this.walls, deactivateProjectile);
  }

  tryFire(target, now) {
    if (!isCooldownReady(this.fireCooldown, now)) return;
    const fired = fireProjectile(
      this.projectiles,
      this.player,
      target,
      this.balance.projectile.speed,
    );
    if (!fired) return;
    this.player.performOnce('shoot', now);
    this.fireCooldown = startCooldown(this.fireCooldown, now, this.balance.player.fireCooldownMs);
  }

  createFloor() {
    const { width, height } = this.scale;
    const { room } = this.balance;
    this.add.rectangle(width / 2, height / 2, room.width, room.height, room.floorColor);
  }

  createWalls() {
    const { width, height } = this.scale;
    const { room } = this.balance;
    this.walls = this.physics.add.staticGroup();

    for (const shape of createWallShapes(room, width, height)) {
      const wall = this.add.rectangle(shape.x, shape.y, shape.width, shape.height, room.wallColor);
      this.walls.add(wall);
    }
  }
}
