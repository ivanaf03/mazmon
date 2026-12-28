import { compareProgress, mergeCollections, mergeRecruits } from '../core/meta/merge.js';
import { RUN_STEPS, decideRunStep } from '../core/meta/runSync.js';
import { recruitedIds } from '../core/run/collection.js';
import { SAVE_KINDS } from '../core/run/saveFormat.js';
import {
  fromProgressRecord,
  fromRunRecord,
  toProgressRecord,
  toRunRecord,
} from './cloudRecords.js';

const MAX_ATTEMPTS = 3;

function mergeWithCloud(local, { recruits, progress }) {
  const withRecruits = mergeRecruits(local, [...recruits]);
  return progress ? mergeCollections(withRecruits, progress) : withRecruits;
}

export function createSync({ cloud, saves, collection, link }) {
  let snapshot = null;
  let runEdits = 0;

  async function pull(userId) {
    const [pokemonIds, progress, run] = await Promise.all([
      cloud.recruits.read(userId),
      cloud.progress.read(userId),
      cloud.run.read(userId),
    ]);
    snapshot = {
      recruits: new Set(pokemonIds),
      progress: progress && fromProgressRecord(progress, pokemonIds),
      progressSeen: progress?.updatedAt ?? null,
      run: run && { data: fromRunRecord(run), updatedAt: run.updatedAt },
    };
    collection.set(mergeWithCloud(collection.get(), snapshot));
  }

  async function pushRecruits(userId, current) {
    const missing = recruitedIds(current).filter((id) => !snapshot.recruits.has(id));
    if (missing.length === 0) return;
    await cloud.recruits.add(userId, missing);
    missing.forEach((id) => snapshot.recruits.add(id));
  }

  async function pushProgress(userId, current) {
    if (snapshot.progress && compareProgress(current, snapshot.progress) <= 0) return true;
    const record = toProgressRecord(current);
    const updatedAt = await cloud.progress.write({ userId, record, seen: snapshot.progressSeen });
    if (!updatedAt) return false;
    snapshot = { ...snapshot, progress: current, progressSeen: updatedAt };
    return true;
  }

  function settleRun(run, isDirty = false) {
    if (snapshot) snapshot = { ...snapshot, run };
    link.update({ runSeen: run?.updatedAt ?? null, runDirty: isDirty });
  }

  async function uploadRun(userId, data) {
    const editsBefore = runEdits;
    const seen = snapshot.run?.updatedAt ?? null;
    const updatedAt = await cloud.run.write({ userId, record: toRunRecord(data), seen });
    if (!updatedAt) return false;
    settleRun({ data, updatedAt }, runEdits !== editsBefore);
    return true;
  }

  async function removeRun(userId) {
    const editsBefore = runEdits;
    const removed = await cloud.run.remove({ userId, seen: snapshot.run.updatedAt });
    if (removed) settleRun(null, runEdits !== editsBefore);
    return removed;
  }

  function nextRunStep(local) {
    const { runSeen, runDirty } = link.current();
    return decideRunStep({ local, cloud: snapshot.run, seen: runSeen, isDirty: runDirty });
  }

  async function pushRun(userId) {
    const local = saves.load(SAVE_KINDS.run);
    const step = nextRunStep(local);
    if (step === RUN_STEPS.upload) return uploadRun(userId, local);
    if (step === RUN_STEPS.remove) return removeRun(userId);
    if (step === RUN_STEPS.adopt) settleRun(snapshot.run);
    return true;
  }

  async function attempt(userId) {
    if (!snapshot) await pull(userId);
    const current = collection.get();
    await pushRecruits(userId, current);
    return (await pushProgress(userId, current)) && pushRun(userId);
  }

  return {
    async synchronize(userId) {
      for (let tries = 0; tries < MAX_ATTEMPTS; tries += 1) {
        if (await attempt(userId)) return;
        snapshot = null;
      }
      throw new Error('The cloud kept changing while saving');
    },
    forgetCloud() {
      snapshot = null;
    },
    noteRunEdit() {
      runEdits += 1;
      link.update({ runDirty: true });
    },
    pendingRun() {
      if (!snapshot || !link.current()) return null;
      const localRun = saves.load(SAVE_KINDS.run);
      const step = nextRunStep(localRun);
      if (step !== RUN_STEPS.ask && step !== RUN_STEPS.replace) return null;
      return { isChoice: step === RUN_STEPS.ask, localRun, cloudRun: snapshot.run };
    },
    takeCloudRun({ cloudRun }) {
      if (cloudRun) saves.save(SAVE_KINDS.run, cloudRun.data);
      else saves.remove(SAVE_KINDS.run);
      settleRun(cloudRun);
    },
    keepLocalRun({ cloudRun }) {
      settleRun(cloudRun, true);
    },
  };
}
