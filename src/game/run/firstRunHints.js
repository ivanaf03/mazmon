import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { createHints } from '../ui/hints.js';

const HINTS_KEY = 'hints';

export function hasSeenHint(registry, id) {
  return registry.get(HINTS_KEY).seen.includes(id);
}

export function markHintSeen(registry, saves, id) {
  const hints = { seen: [...registry.get(HINTS_KEY).seen, id] };
  registry.set(HINTS_KEY, hints);
  saves.save(SAVE_KINDS.hints, hints);
}

export function createFirstRunHints(scene, { text, saves }) {
  return createHints(scene, {
    text,
    seen: scene.registry.get(HINTS_KEY).seen,
    onSeen: (id) => markHintSeen(scene.registry, saves, id),
  });
}
