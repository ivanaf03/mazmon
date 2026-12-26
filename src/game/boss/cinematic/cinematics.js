export const CINEMATIC_SCENE = 'BossCinematic';

export function createCinematics(scene) {
  const waiting = [];
  const seen = [];
  let isPlaying = false;

  function nextAct() {
    const act = waiting.shift() ?? null;
    if (act) seen.push(act);
    return act;
  }

  function finish() {
    isPlaying = false;
    scene.scene.resume();
    seen.splice(0).forEach(({ onDone }) => onDone?.());
  }

  return {
    play(act) {
      waiting.push(act);
      if (isPlaying) return;
      isPlaying = true;
      scene.scene.pause();
      scene.scene.launch(CINEMATIC_SCENE, { nextAct, onFinish: finish });
    },
  };
}
