import { pickOne } from '../../core/random/pick.js';
import { KIT_TEXTURE } from '../assets/kitArt.js';
import { AMBIENT_LOOPS, DURATIONS } from '../ui/theme.js';

const KINDS = ['gem', 'gem', 'amber', 'crimson'];
const BLINKS = 2;

export function createDarkEyes(scene, { area, roll }) {
  const eyes = scene.add.image(area.x, area.y, KIT_TEXTURE).setVisible(false);
  const wait = (ms, action) => scene.time.delayedCall(ms, action);

  function hide() {
    eyes.setVisible(false);
    wait(AMBIENT_LOOPS.eyesAway * (1 + roll()), appear);
  }

  function blink(kind, remaining) {
    eyes.setFrame(`eyes-${kind}-open`);
    wait(AMBIENT_LOOPS.eyesStare * (1 + roll()), () => {
      eyes.setFrame(`eyes-${kind}-half`);
      wait(DURATIONS.fast, () => (remaining > 0 ? blink(kind, remaining - 1) : hide()));
    });
  }

  function appear() {
    const x = Math.round(area.x + roll() * area.width);
    eyes.setPosition(x, Math.round(area.y + roll() * area.height)).setVisible(true);
    blink(pickOne(KINDS, roll), BLINKS);
  }

  hide();
}
