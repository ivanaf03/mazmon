import { DEPTHS } from '../ui/theme.js';

const NOTHING = () => {};

export function createCasts(kit, { advance, draw, finish = NOTHING }) {
  const casts = Array.from({ length: kit.visuals.pools.casts }, () => ({
    active: false,
    graphics: kit.scene.add.graphics().setDepth(DEPTHS.warnings).setVisible(false),
  }));

  function stop(cast) {
    cast.active = false;
    cast.graphics.clear().setVisible(false);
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

  function isActive(fighter, attack) {
    return casts.some((cast) => cast.active && cast.fighter === fighter && cast.attack === attack);
  }

  return { start, update, clearFrom, isActive };
}
