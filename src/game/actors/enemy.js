export function createEnemy(scene, config, position) {
  const enemy = scene.add.circle(position.x, position.y, config.radius, config.color);
  scene.physics.add.existing(enemy);
  enemy.body.setCircle(config.radius);
  return enemy;
}

export function chaseTarget(scene, enemy, target, speed) {
  scene.physics.moveToObject(enemy, target, speed);
}

export function deactivateEnemy(enemy) {
  enemy.body.stop();
  enemy.body.enable = false;
  enemy.setActive(false).setVisible(false);
}
