import { DEPTHS } from '../ui/theme.js';
import { SHOT_TEXTURE } from './art/shotArt.js';

const NOTHING = () => {};

export function createCasts(kit, { advance, draw, finish = NOTHING }) {
  const casts = Array.from({ length: kit.visuals.pools.casts }, () => ({
    active: false,
    graphics: kit.scene.add.graphics().setDepth(DEPTHS.warnings).setVisible(false),
    prop: kit.scene.add.image(0, 0, SHOT_TEXTURE).setDepth(DEPTHS.warnings).setVisible(false),
  }));

  function stop(cast) {
    cast.active = false;
    cast.graphics.clear().setVisible(false);
    cast.prop.setVisible(false);
    finish(cast);
  }

  function redraw(cast) {
    cast.graphics.clear();
    draw(cast.graphics, cast);
  }

  function start(details) {
    const cast = casts.find((candidate) => !candidate.active);
    if (!cast) return;
    Object.assign(cast, details, { active: true, elapsedMs: 0 });
    cast.graphics.setVisible(true);
    redraw(cast);
  }

  function update(delta) {
    for (const cast of casts) {
      if (!cast.active) continue;
      cast.elapsedMs += delta;
      if (cast.fighter.alive && advance(cast)) redraw(cast);
      else stop(cast);
    }
  }

  function clearFrom(fighter) {
    casts.filter((cast) => cast.active && cast.fighter === fighter).forEach(stop);
  }

  return {
    start,
    update,
    clearFrom,
    isFull: () => casts.every((cast) => cast.active),
    active: () => casts.filter((cast) => cast.active),
  };
}
