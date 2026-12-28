import { SAVE_STATUS, parseSave, serializeSave } from '../core/run/saveFormat.js';

const KEY_PREFIX = 'mazmon.';
const CORRUPT_SUFFIX = '.corrupt';

export const saveKeyOf = (kind) => `${KEY_PREFIX}${kind}`;

export function createSaves(storageOf, { onCorrupt }) {
  function setAside(kind, raw) {
    const storage = storageOf(kind);
    storage.save(`${saveKeyOf(kind)}${CORRUPT_SUFFIX}`, raw);
    storage.remove(saveKeyOf(kind));
    onCorrupt(kind);
  }

  return {
    load(kind) {
      const raw = storageOf(kind).load(saveKeyOf(kind));
      const result = parseSave(kind, raw);
      if (result.status === SAVE_STATUS.corrupt) setAside(kind, raw);
      return result.data;
    },
    save: (kind, data) => storageOf(kind).save(saveKeyOf(kind), serializeSave(kind, data)),
    remove: (kind) => storageOf(kind).remove(saveKeyOf(kind)),
  };
}

export function watchSaves(saves, onChange) {
  return {
    load: saves.load,
    save(kind, data) {
      saves.save(kind, data);
      onChange(kind);
    },
    remove(kind) {
      saves.remove(kind);
      onChange(kind);
    },
  };
}
