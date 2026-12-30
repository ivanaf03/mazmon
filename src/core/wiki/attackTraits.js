const FULL_CIRCLE = 360;
const NO_VALUES = () => ({});
const WEBBED_EFFECT = 'webbed';

const isNova = ({ settings }) => settings.spreadDegrees === FULL_CIRCLE;

function slowestPace(effects) {
  return Math.min(...effects.map(({ speedMultiplier = 1 }) => speedMultiplier));
}

const webbedEffect = ({ web }) => web?.effects.find(({ id }) => id === WEBBED_EFFECT);

const SETTING_TRAITS = [
  {
    id: 'nova',
    applies: isNova,
    values: ({ count }) => ({ count }),
  },
  {
    id: 'multiShot',
    applies: (attack) => attack.settings.count > 1 && !isNova(attack),
    values: ({ count, spreadDegrees }) => ({ count, spreadDegrees }),
  },
  {
    id: 'leadShot',
    applies: ({ settings }) => settings.leadShot !== undefined,
    values: ({ leadShot }) => ({ powerMultiplier: leadShot.powerMultiplier }),
  },
  {
    id: 'stream',
    applies: ({ shape, settings }) => shape === 'stream' && !settings.endRadius,
    values: ({ droplets, durationMs }) => ({ droplets, durationMs }),
  },
  {
    id: 'flame',
    applies: ({ shape, settings }) => shape === 'stream' && settings.endRadius > 0,
    values: ({ droplets, durationMs }) => ({ droplets, durationMs }),
  },
  { id: 'lob', applies: ({ shape }) => shape === 'lob', values: ({ flightMs }) => ({ flightMs }) },
  { id: 'dash', applies: ({ shape }) => shape === 'dash', values: NO_VALUES },
  { id: 'fissure', applies: ({ shape }) => shape === 'fissure', values: NO_VALUES },
  { id: 'shadowStep', applies: ({ shape }) => shape === 'shadowStep', values: NO_VALUES },
  { id: 'wave', applies: ({ shape }) => shape === 'wave', values: NO_VALUES },
  {
    id: 'erasesShots',
    applies: ({ settings }) => settings.erasesShots === true,
    values: NO_VALUES,
  },
  { id: 'grows', applies: ({ settings }) => settings.endRadius > 0, values: NO_VALUES },
  {
    id: 'bombs',
    applies: ({ settings }) => settings.bombs !== undefined,
    values: ({ bombs }) => ({ count: bombs.count }),
  },
  {
    id: 'bounces',
    applies: ({ settings }) => settings.bounces !== undefined,
    values: ({ bounces }) => ({
      count: bounces.count,
      powerMultiplier: bounces.powerMultiplier,
    }),
  },
  {
    id: 'web',
    applies: ({ settings }) => settings.web !== undefined,
    values: ({ web }) => ({
      durationMs: web.durationMs,
      maxActive: web.maxActive,
      speedMultiplier: slowestPace(web.effects),
    }),
  },
  {
    id: WEBBED_EFFECT,
    applies: ({ settings }) => webbedEffect(settings) !== undefined,
    values: (settings) => {
      const { durationMs, vulnerabilityMultiplier } = webbedEffect(settings);
      return { durationMs, vulnerabilityMultiplier };
    },
  },
  { id: 'recall', applies: ({ settings }) => settings.recall !== undefined, values: NO_VALUES },
  { id: 'pull', applies: ({ settings }) => settings.pull !== undefined, values: NO_VALUES },
  {
    id: 'shards',
    applies: ({ settings }) => settings.shards !== undefined,
    values: ({ shards }) => ({ count: shards.count }),
  },
  {
    id: 'flightPower',
    applies: ({ settings }) => settings.flightMultiplier !== undefined,
    values: ({ flightMultiplier }) => ({ flightMultiplier }),
  },
  { id: 'homing', applies: ({ settings }) => settings.homingTurnRate > 0, values: NO_VALUES },
  {
    id: 'zone',
    applies: ({ settings }) => settings.zone !== undefined,
    values: ({ zone }) => ({ durationMs: zone.durationMs, tickMs: zone.tickMs }),
  },
];

function settingTraits(attack) {
  return SETTING_TRAITS.filter((trait) => trait.applies(attack)).map((trait) => ({
    id: trait.id,
    values: trait.values(attack.settings),
  }));
}

function criticalTraits(attack) {
  if (attack.critChance === undefined) return [];
  return [{ id: 'critical', values: { critChance: attack.critChance } }];
}

function executeTraits({ execute }) {
  return execute ? [{ id: 'execute', values: { ...execute } }] : [];
}

function finisherTraits({ finisher }) {
  if (!finisher) return [];
  const { every, power, settings } = finisher;
  return [{ id: 'combo', values: { every, power, radius: settings.slamRadius } }];
}

const OBSTACLE_TRAITS = { pass: 'passesObstacles', break: 'breaksObstacles' };

function obstacleTraits(attack) {
  const id = OBSTACLE_TRAITS[attack.obstacles];
  return id ? [{ id, values: {} }] : [];
}

function effectTraits(effects = []) {
  return effects.map(({ id, ...values }) => ({ id, values }));
}

function recallEffectTraits({ effects, settings }) {
  const known = new Set(effects.map(({ id }) => id));
  return effectTraits(settings.recall?.effects.filter(({ id }) => !known.has(id)));
}

export function attackTraits(attack) {
  return [
    ...settingTraits(attack),
    ...obstacleTraits(attack),
    ...criticalTraits(attack),
    ...executeTraits(attack),
    ...finisherTraits(attack),
    ...effectTraits(attack.effects),
    ...recallEffectTraits(attack),
  ];
}
