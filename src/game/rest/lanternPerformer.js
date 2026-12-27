import { REST_TEXTURES, lanternAnimation } from '../assets/restArt.js';
import { createStageActor } from '../cinematic/stageActor.js';
import { AMBIENT_LOOPS, DURATIONS } from '../ui/theme.js';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { BULB_CENTER, LANTERN_FRAME } from './lanternGeometry.js';

const SCALE = 4;
const BULB_OFFSET_Y = (BULB_CENTER.y - LANTERN_FRAME.height / 2) * SCALE;
const SWELL = { lantern: 1.08, pulse: 1.1 };
const WAVE = { scale: 30, alpha: 0.6 };
const SWELL_EASE = 'Back.easeOut';
const PULSE_EASE = 'Sine.easeInOut';
const WAVE_EASE = 'Cubic.easeOut';

export function createLanternPerformer(scene, { light, look }) {
  const { body, spot, enter, leave } = createStageActor(scene, {
    color: look.color,
    addCopy: () =>
      scene.add
        .sprite(0, 0, REST_TEXTURES.lantern)
        .setScale(SCALE)
        .play(lanternAnimation(light.id)),
  });
  const bulb = { x: spot.x, y: spot.y + BULB_OFFSET_Y };
  const addLight = (alpha) =>
    scene.add
      .image(0, BULB_OFFSET_Y, REST_TEXTURES.light)
      .setTint(look.color)
      .setAlpha(alpha)
      .setScale(0);
  const halo = addLight(look.stage.alpha);
  body.addAt(halo, 0);

  function breathe() {
    scene.tweens.add({
      targets: halo,
      scale: look.stage.scale * SWELL.pulse,
      duration: AMBIENT_LOOPS.lanternFlicker,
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
    bulb,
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
        scale: SWELL.lantern,
        duration: DURATIONS.medium,
        ease: SWELL_EASE,
        yoyo: true,
      });
    },
  };
}
