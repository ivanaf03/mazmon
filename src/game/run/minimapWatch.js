import { HUD_KEYS } from './hudReport.js';

const HALF = 2;

function overlaps(area, actor) {
  const halfWidth = actor.displayWidth / HALF;
  const halfHeight = actor.displayHeight / HALF;
  return (
    actor.x + halfWidth > area.x &&
    actor.x - halfWidth < area.x + area.width &&
    actor.y + halfHeight > area.y &&
    actor.y - halfHeight < area.y + area.height
  );
}

export function createMinimapWatch(scene, { area, fighters }) {
  let covered = false;
  scene.registry.set(HUD_KEYS.covered, covered);

  function update() {
    const next = fighters.living().some((fighter) => overlaps(area, fighter.actor));
    if (next === covered) return;
    covered = next;
    scene.registry.set(HUD_KEYS.covered, covered);
  }

  return { update };
}
