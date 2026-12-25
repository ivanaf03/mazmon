import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { createHints } from '../ui/hints.js';

const HINTS_KEY = 'hints';

export function createFirstRunHints(scene, { text, saves }) {
  return createHints(scene, {
    text,
    seen: scene.registry.get(HINTS_KEY).seen,
    onSeen: (id) => {
      const hints = { seen: [...scene.registry.get(HINTS_KEY).seen, id] };
      scene.registry.set(HINTS_KEY, hints);
      saves.save(SAVE_KINDS.hints, hints);
    },
  });
}
