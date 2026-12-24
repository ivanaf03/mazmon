import Phaser from 'phaser';

const ABOVE_ACTORS_DEPTH = 1000;

export function createProjectilePool(scene, config) {
  const pool = scene.physics.add.group({ maxSize: config.poolSize });

  for (let index = 0; index < config.poolSize; index += 1) {
    const projectile = scene.add.circle(0, 0, config.radius, config.color);
    projectile.setDepth(ABOVE_ACTORS_DEPTH);
    pool.add(projectile);
    projectile.body.setCircle(config.radius);
    deactivateProjectile(projectile);
  }

  return pool;
}

export function deactivateProjectile(projectile) {
  projectile.body.stop();
  projectile.body.enable = false;
  projectile.setActive(false).setVisible(false);
}

export function findProjectileHit(pool, target, hurtRadius) {
  return pool
    .getChildren()
    .find(
      (projectile) =>
        projectile.active &&
        Phaser.Math.Distance.Between(projectile.x, projectile.y, target.x, target.y) <= hurtRadius,
    );
}

export function fireProjectile(pool, origin, target, speed) {
  const projectile = pool.getFirstDead(false);
  if (!projectile) return false;

  const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
  projectile.body.enable = true;
  projectile.body.reset(origin.x, origin.y);
  projectile.setActive(true).setVisible(true);
  projectile.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  return true;
}
