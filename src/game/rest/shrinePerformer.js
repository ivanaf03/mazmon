import { REST_TEXTURES, shrineAnimation } from '../assets/restArt.js';
import { createStageActor } from '../cinematic/stageActor.js';
import { AMBIENT_LOOPS, DURATIONS } from '../ui/theme.js';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { CRYSTAL_CENTER, SHRINE_FRAME } from './shrineGeometry.js';

const SCALE = 4;
const CRYSTAL_OFFSET_Y = (CRYSTAL_CENTER.y - SHRINE_FRAME.height / 2) * SCALE;
const SWELL = { shrine: 1.08, pulse: 1.1 };
const WAVE = { scale: 30, alpha: 0.6 };
const SWELL_EASE = 'Back.easeOut';
const PULSE_EASE = 'Sine.easeInOut';
const WAVE_EASE = 'Cubic.easeOut';

export function createShrinePerformer(scene, { light, look }) {
  const { body, spot, enter, leave } = createStageActor(scene, {
    color: look.color,
    addCopy: () =>
      scene.add.sprite(0, 0, REST_TEXTURES.shrine).setScale(SCALE).play(shrineAnimation(light.id)),
  });
  const crystal = { x: spot.x, y: spot.y + CRYSTAL_OFFSET_Y };
  const addLight = (alpha) =>
    scene.add
      .image(0, CRYSTAL_OFFSET_Y, REST_TEXTURES.light)
      .setTint(look.color)
      .setAlpha(alpha)
      .setScale(0);
  const halo = addLight(look.stage.alpha);
  body.addAt(halo, 0);

  function breathe() {
    scene.tweens.add({
      targets: halo,
      scale: look.stage.scale * SWELL.pulse,
      duration: AMBIENT_LOOPS.shrinePulse,
      ease: PULSE_EASE,
      yoyo: true,
      repeat: -1,
    });
  }

  function spreadWave() {
    const wave = addLight(WAVE.alpha);
    body.addAt(wave, 0);
    scene.tweens.add({
      targets: wave,
      scale: WAVE.scale,
      alpha: 0,
      duration: DURATIONS.slow,
      ease: WAVE_EASE,
      onComplete: () => wave.destroy(),
    });
  }

  return {
    crystal,
    enter,
    leave,
    ignite() {
      const isCalm = usesReducedEffects(scene);
      scene.tweens.add({
        targets: halo,
        scale: look.stage.scale,
        duration: DURATIONS.slow,
        ease: SWELL_EASE,
        onComplete: isCalm ? undefined : breathe,
      });
      if (isCalm) return;
      spreadWave();
      scene.tweens.add({
        targets: body,
        scale: SWELL.shrine,
        duration: DURATIONS.medium,
        ease: SWELL_EASE,
        yoyo: true,
      });
    },
  };
}
