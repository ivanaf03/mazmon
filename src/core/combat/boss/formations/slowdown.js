const TIMINGS = [
  'intervalMs',
  'warnMs',
  'stepMs',
  'spacingMs',
  'volleyGapMs',
  'dashMs',
  'diveMs',
  'holdMs',
];

function slowedSpeed(settings, slowdown) {
  if (settings.speed === undefined) return settings;
  return { ...settings, speed: settings.speed / slowdown };
}

function slowedTimings(settings, slowdown) {
  const timings = TIMINGS.filter((name) => settings[name] !== undefined);
  return Object.fromEntries(timings.map((name) => [name, settings[name] * slowdown]));
}

export function slowedSettings(settings, slowdown) {
  const slowed = { ...slowedSpeed(settings, slowdown), ...slowedTimings(settings, slowdown) };
  if (!settings.shot) return slowed;
  return { ...slowed, shot: slowedSpeed(settings.shot, slowdown) };
}
