import { SAVE_STATUS, parseSave, serializeSave } from '../core/run/saveFormat.js';

const KEY_PREFIX = 'mazmon.';
const CORRUPT_SUFFIX = '.corrupt';

export function createSaves(storage, { onCorrupt }) {
  const keyOf = (kind) => `${KEY_PREFIX}${kind}`;

  function setAside(kind, raw) {
    storage.save(`${keyOf(kind)}${CORRUPT_SUFFIX}`, raw);
    storage.remove(keyOf(kind));
    onCorrupt(kind);
  }

  return {
    load(kind) {
      const raw = storage.load(keyOf(kind));
      const result = parseSave(kind, raw);
      if (result.status === SAVE_STATUS.corrupt) setAside(kind, raw);
      return result.data;
    },
    save: (kind, data) => storage.save(keyOf(kind), serializeSave(kind, data)),
    remove: (kind) => storage.remove(keyOf(kind)),
  };
}
