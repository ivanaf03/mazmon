export function shakeCamera(scene, feedback) {
  scene.cameras.main.shake(feedback.shakeMs, feedback.shakeIntensity);
}
