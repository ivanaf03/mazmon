import { machineParts } from './machineView.js';
import { CAPSULE_SOUNDS } from '../audio/soundEvents.js';
import { CAPSULE_MACHINE, DURATIONS } from '../ui/theme.js';

const FLIGHT = { arcRatio: 0.45, spins: 2.5, edgeOn: 0.3 };
const SWALLOW = { sparks: 8, flashRadius: 6, dip: 1 };

function flyToSlot({ dish, tracker, timings, reduced, lookAt }, onArrive) {
  const { coin, slotPoint } = dish;
  dish.lift();
  const start = { x: coin.x, y: coin.y, scale: coin.scaleY };
  const arc = Math.hypot(slotPoint.x - start.x, slotPoint.y - start.y) * FLIGHT.arcRatio;
  const flight = { progress: 0 };
  tracker.tween({
    targets: flight,
    progress: 1,
    duration: timings.coinMs,
    ease: 'Sine.easeInOut',
    onUpdate: () => {
      const { progress } = flight;
      const facing = Math.abs(Math.cos(progress * FLIGHT.spins * Math.PI));
      const width = reduced ? 1 - progress : facing;
      const scale = start.scale + (1 - start.scale) * progress;
      coin.setPosition(
        start.x + (slotPoint.x - start.x) * progress,
        start.y +
          (slotPoint.y - start.y) * progress -
          Math.sin(progress * Math.PI) * (reduced ? 0 : arc),
      );
      coin.setScale(Math.max(FLIGHT.edgeOn, width) * scale, scale);
      lookAt(coin);
    },
    onComplete: onArrive,
  });
}

function swallow({ view, dish, effects, tracker, reduced, blink }) {
  const color = CAPSULE_MACHINE.coin;
  effects.flash(dish.slotPoint, { color, radius: SWALLOW.flashRadius });
  effects.burst(dish.slotPoint, { color, count: SWALLOW.sparks });
  blink();
  if (reduced) return;
  tracker.tween({
    targets: machineParts(view),
    y: `+=${SWALLOW.dip}`,
    duration: DURATIONS.fast / 2,
    yoyo: true,
  });
}

export function insertCoin(context) {
  const { dish, tracker, timings, audio, done } = context;
  flyToSlot(context, () => {
    audio.play(CAPSULE_SOUNDS.coin);
    swallow(context);
    tracker.tween({
      targets: dish.coin,
      scaleX: 0,
      duration: timings.coinSlideMs,
      ease: 'Quad.easeIn',
      onComplete: () => tracker.delay(DURATIONS.fast, done),
    });
  });
}
