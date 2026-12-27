const NORMAL_SPEED = 1;

function setSpeed(scene, scale) {
  scene.speedScale = scale;
  scene.tweens.timeScale = scale;
  scene.physics.world.timeScale = NORMAL_SPEED / scale;
}

export function playSlowMotion(scene, { slowMotionScale, slowMotionMs }, onDone) {
  setSpeed(scene, slowMotionScale);
  scene.time.delayedCall(slowMotionMs, () => {
    setSpeed(scene, NORMAL_SPEED);
    onDone();
  });
}
