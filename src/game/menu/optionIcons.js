const OPTIONS = [
  'continue',
  'newRun',
  'capsule',
  'wiki',
  'stats',
  'ranking',
  'settings',
  'credits',
  'testRoom',
];

export const OPTION_ICONS = Object.freeze(
  Object.fromEntries(OPTIONS.map((option) => [option, { frame: `icon-${option}` }])),
);
