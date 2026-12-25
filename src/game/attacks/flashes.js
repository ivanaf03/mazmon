import { DEPTHS } from '../ui/theme.js';

const FLASH_DEPTH = DEPTHS.warnings;

export function createFlashes(scene, size) {
  const entries = Array.from({ length: size }, () => ({
    graphics: scene.add.graphics().setDepth(FLASH_DEPTH).setVisible(false),
    remainingMs: 0,
  }));

  function show(draw, durationMs) {
    const entry = entries.find((candidate) => candidate.remainingMs <= 0);
    if (!entry) return;
    entry.graphics.clear();
    draw(entry.graphics);
    entry.graphics.setVisible(true);
    entry.remainingMs = durationMs;
  }

  function update(delta) {
    for (const entry of entries) {
      if (entry.remainingMs <= 0) continue;
      entry.remainingMs -= delta;
      if (entry.remainingMs <= 0) entry.graphics.setVisible(false);
    }
  }

  return { show, update };
}
