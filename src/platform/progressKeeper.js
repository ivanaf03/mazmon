import { mergeCollections } from '../core/meta/merge.js';
import { SAVE_KINDS, parseSave } from '../core/run/saveFormat.js';
import { saveKeyOf } from './saves.js';

const BETA_BACKUP_KEY = 'mazmon.betaBackup';
const PARKED_PREFIX = 'mazmon.parked.';
const PROGRESS_KINDS = [SAVE_KINDS.collection, SAVE_KINDS.run];

export const isProgress = (kind) => PROGRESS_KINDS.includes(kind);

export function createProgressKeeper({ device, tab, saves, collection, link }) {
  const rawProgress = () =>
    Object.fromEntries(PROGRESS_KINDS.map((kind) => [kind, device.load(saveKeyOf(kind))]));
  const hasProgress = () => Object.values(rawProgress()).some((raw) => raw !== null);

  function backUpBeta() {
    if (device.load(BETA_BACKUP_KEY) || !hasProgress()) return;
    device.save(BETA_BACKUP_KEY, JSON.stringify(rawProgress()));
  }

  function clearFrom(storage) {
    PROGRESS_KINDS.forEach((kind) => storage.remove(saveKeyOf(kind)));
  }

  function mergeSaved(raw) {
    const { data } = parseSave(SAVE_KINDS.collection, raw);
    if (data) collection.set(mergeCollections(collection.get(), data));
  }

  function unpark(userId) {
    const key = `${PARKED_PREFIX}${userId}`;
    const raw = device.load(key);
    if (raw === null) return;
    const { progress, runSeen, runDirty } = JSON.parse(raw);
    mergeSaved(progress.collection);
    if (progress.run && !saves.load(SAVE_KINDS.run)) {
      device.save(saveKeyOf(SAVE_KINDS.run), progress.run);
      link.update({ runSeen, runDirty });
    }
    device.remove(key);
  }

  return {
    hasDeviceProgress: hasProgress,
    adoptGuest(userId) {
      const guestCollection = collection.get();
      const guestRun = saves.load(SAVE_KINDS.run);
      backUpBeta();
      link.start({ userId, runSeen: null, runDirty: guestRun !== null });
      collection.set(guestCollection);
      if (guestRun) saves.save(SAVE_KINDS.run, guestRun);
      else saves.remove(SAVE_KINDS.run);
      clearFrom(tab);
      unpark(userId);
    },
    absorbTab() {
      const raw = tab.load(saveKeyOf(SAVE_KINDS.collection));
      if (raw) mergeSaved(raw);
      clearFrom(tab);
    },
    park() {
      const { userId, runSeen, runDirty } = link.current();
      const parked = { progress: rawProgress(), runSeen, runDirty };
      device.save(`${PARKED_PREFIX}${userId}`, JSON.stringify(parked));
    },
    clear() {
      clearFrom(device);
      clearFrom(tab);
      link.clear();
    },
    forgetBackup: () => device.remove(BETA_BACKUP_KEY),
  };
}
