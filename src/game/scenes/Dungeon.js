import Phaser from 'phaser';
import { createCooldown, isCooldownReady, startCooldown } from '../../core/combat/cooldown.js';
import { createHealth, isDead, takeDamage, takeHit } from '../../core/combat/health.js';
import { createInput } from '../../platform/input.js';
import { chaseTarget, createEnemy, deactivateEnemy } from '../actors/enemy.js';
import { applyKnockback, flashShape, shakeCamera } from '../effects/hitFeedback.js';
import {
  createProjectilePool,
  deactivateProjectile,
  fireProjectile,
} from '../attacks/projectile.js';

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
  }

  create() {
    this.createFloor();
    this.createWalls();
    this.createPlayer();
    this.physics.add.collider(this.player, this.walls);
    this.createProjectiles();
    this.createEnemy();
    this.controls = createInput(this.input);
    this.fireCooldown = createCooldown();
    this.playerHealth = createHealth(this.balance.player.maxHealth);
    this.playerKnockbackUntil = 0;
    this.enemyKnockbackUntil = 0;
  }

  update(time) {
    const now = this.time.now;
    const intents = this.controls.read(this.cameras.main);
    if (now >= this.playerKnockbackUntil) this.movePlayer(intents.move);
    if (intents.attack) this.tryFire(intents.aim, time);
    if (this.enemy.active && now >= this.enemyKnockbackUntil) {
      chaseTarget(this, this.enemy, this.player, this.balance.enemy.speed);
    }
  }

  createEnemy() {
    const { width, height } = this.scale;
    const { spawnOffsetX, spawnOffsetY, maxHealth } = this.balance.enemy;
    const position = { x: width / 2 + spawnOffsetX, y: height / 2 + spawnOffsetY };
    this.enemy = createEnemy(this, this.balance.enemy, position);
    this.enemyHealth = createHealth(maxHealth);
    this.physics.add.collider(this.enemy, this.walls);
    this.physics.add.overlap(this.enemy, this.projectiles, (enemy, projectile) =>
      this.onEnemyHit(projectile),
    );
    this.physics.add.collider(this.player, this.enemy, () => this.onPlayerTouched());
  }

  onEnemyHit(projectile) {
    const { enemy, feedback } = this.balance;
    deactivateProjectile(projectile);
    this.enemyHealth = takeDamage(this.enemyHealth, this.balance.projectile.damage);
    if (isDead(this.enemyHealth)) {
      deactivateEnemy(this.enemy);
      return;
    }
    flashShape(this, this.enemy, enemy.color, feedback);
    this.enemyKnockbackUntil = applyKnockback(this, this.enemy, projectile, enemy.knockback);
  }

  onPlayerTouched() {
    const { enemy, player, feedback } = this.balance;
    const { health, landed } = takeHit(
      this.playerHealth,
      enemy.contactDamage,
      this.time.now,
      player.invulnerabilityMs,
    );
    this.playerHealth = health;
    if (!landed) return;
    if (isDead(health)) {
      this.scene.restart();
      return;
    }
    flashShape(this, this.player, player.color, feedback);
    this.playerKnockbackUntil = applyKnockback(this, this.player, this.enemy, player.knockback);
    shakeCamera(this, feedback);
  }

  createProjectiles() {
    this.projectiles = createProjectilePool(this, this.balance.projectile);
    this.physics.add.overlap(this.projectiles, this.walls, deactivateProjectile);
  }

  tryFire(target, time) {
    if (!isCooldownReady(this.fireCooldown, time)) return;
    const fired = fireProjectile(this.projectiles, this.player, target, this.balance.projectile.speed);
    if (!fired) return;
    this.fireCooldown = startCooldown(this.fireCooldown, time, this.balance.player.fireCooldownMs);
  }

  createPlayer() {
    const { width, height } = this.scale;
    const { radius, color } = this.balance.player;
    this.player = this.add.circle(width / 2, height / 2, radius, color);
    this.physics.add.existing(this.player);
    this.player.body.setCircle(radius);
  }

  movePlayer(move) {
    const { speed } = this.balance.player;
    this.player.body.setVelocity(move.x * speed, move.y * speed);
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
