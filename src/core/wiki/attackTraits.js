const SETTING_TRAITS = [
  {
    id: 'multiShot',
    applies: (settings) => settings.count > 1,
    values: ({ count, spreadDegrees }) => ({ count, spreadDegrees }),
  },
  {
    id: 'pierce',
    applies: (settings) => settings.pierce > 0,
    values: ({ pierce }) => ({ pierce }),
  },
  {
    id: 'homing',
    applies: (settings) => settings.homingTurnRate > 0,
    values: () => ({}),
  },
  {
    id: 'stream',
    applies: (settings) => settings.droplets > 0,
    values: ({ droplets, durationMs }) => ({ droplets, durationMs }),
  },
  {
    id: 'areaSelf',
    applies: (settings) => settings.origin === 'self',
    values: ({ radius }) => ({ radius }),
  },
  {
    id: 'areaTarget',
    applies: (settings) => settings.origin === 'target',
    values: ({ radius }) => ({ radius }),
  },
  {
    id: 'zone',
    applies: (settings) => settings.zone !== undefined,
    values: ({ zone }) => ({ ...zone }),
  },
];

function settingTraits(settings) {
  return SETTING_TRAITS.filter((trait) => trait.applies(settings)).map((trait) => ({
    id: trait.id,
    values: trait.values(settings),
  }));
}

function criticalTraits(attack) {
  if (attack.critChance === undefined) return [];
  return [{ id: 'critical', values: { critChance: attack.critChance } }];
}

const OBSTACLE_TRAITS = { pass: 'passesObstacles', break: 'breaksObstacles' };

function obstacleTraits(attack) {
  const id = OBSTACLE_TRAITS[attack.obstacles];
  return id ? [{ id, values: {} }] : [];
}

function effectTraits(effects = []) {
  return effects.map(({ id, ...values }) => ({ id, values }));
}

export function attackTraits(attack) {
  return [
    ...settingTraits(attack.settings),
    ...obstacleTraits(attack),
    ...criticalTraits(attack),
    ...effectTraits(attack.effects),
  ];
}
