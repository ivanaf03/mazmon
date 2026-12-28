export const RUN_STEPS = Object.freeze({
  none: 'none',
  upload: 'upload',
  remove: 'remove',
  adopt: 'adopt',
  replace: 'replace',
  ask: 'ask',
});

function isSameRun(one, other) {
  return one.seed === other.seed && one.floor === other.floor && one.elapsedMs === other.elapsedMs;
}

function stepWithSameCloud(local, cloud) {
  if (local) return RUN_STEPS.upload;
  return cloud ? RUN_STEPS.remove : RUN_STEPS.none;
}

export function decideRunStep({ local, cloud, seen, isDirty }) {
  if (local?.legacyRun) return RUN_STEPS.none;
  const cloudChanged = (cloud?.updatedAt ?? null) !== seen;
  if (!cloudChanged) return isDirty ? stepWithSameCloud(local, cloud) : RUN_STEPS.none;
  if (!isDirty) return RUN_STEPS.replace;
  if (!local) return cloud ? RUN_STEPS.replace : RUN_STEPS.adopt;
  if (!cloud?.data.run) return RUN_STEPS.upload;
  return isSameRun(local.run, cloud.data.run) ? RUN_STEPS.adopt : RUN_STEPS.ask;
}
