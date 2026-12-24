export const balance = {
  navigation: {
    refreshMs: 250,
  },
  player: {
    pokemonId: 4,
    invulnerabilityMs: 500,
    knockback: { speed: 180, durationMs: 120 },
  },
  enemy: {
    pokemonId: 19,
    count: 1,
    contactPower: 20,
    knockback: { speed: 140, durationMs: 100 },
    warningMs: 400,
    cooldownMultiplier: 3,
    meleeRange: 48,
    preferredRangeRatio: 0.7,
    distanceTolerance: 16,
  },
  actor: {
    feet: { width: 12, height: 6, belowCenter: 5 },
    hurtRadius: 11,
    fallbackSpriteSize: 24,
  },
  combat: {
    critical: { chance: 0.05, multiplier: 1.5 },
    minimumDamage: 1,
    singleTypeCooldownMultiplier: 0.8,
  },
  attackVisuals: {
    flashMs: 120,
    flashAlpha: 0.55,
    warningAlpha: 0.3,
    zoneAlpha: 0.3,
    lineWidth: 2,
    pools: { projectiles: 60, droplets: 40, streams: 8, flashes: 32, zones: 8 },
  },
  formulas: {
    damage: { base: 0.6, perAttack: 0.8, ratingScale: 100 },
    playerHealth: { base: 80, perPoint: 1.2 },
    enemyHealth: { base: 20, perPoint: 0.6 },
    playerSpeed: { base: 110, perPoint: 0.9 },
    enemySpeedRatio: 0.6,
  },
  typeMultipliers: {
    effective: 1.5,
    neutral: 1,
    resisted: 0.67,
  },
  feedback: {
    shakeMs: 100,
    shakeIntensity: 0.003,
    sparkMs: 120,
    matchups: {
      effective: { flashColor: 0xffffff, flashMs: 140, knockbackScale: 1.5, sparks: 8 },
      neutral: { flashColor: 0xffffff, flashMs: 80, knockbackScale: 1, sparks: 0 },
      resisted: { flashColor: 0x707080, flashMs: 50, knockbackScale: 0.4, sparks: 0 },
    },
    sparkLength: 7,
    critical: { color: 0xffd84a, sparks: 6, sparkLength: 10 },
    statusColors: { burn: 0xf08030, slow: 0x98d8f8, stun: 0xf8d030, weaken: 0xee99ac },
    statusIcon: { spacing: 6, offsetY: 20 },
  },
  dpsCheck: {
    attackRating: 50,
    tolerance: 0.25,
    slowSpeed: 150,
    shortRange: 48,
  },
  testRoom: {
    maxEnemies: 6,
    dpsWindowMs: 3000,
    largeStep: 10,
  },
  recruit: {
    rarityWeights: {
      common: 45,
      uncommon: 30,
      rare: 13,
      veryRare: 7,
      epic: 3.5,
      legendary: 1.5,
    },
  },
  collection: {
    starterIds: [1, 4, 7],
  },
  dungeon: {
    layout: {
      grid: { width: 9, height: 8 },
      startCell: { x: 4, y: 3 },
      branchSkipChance: 0.5,
      minBossDistance: 2,
      maxAttempts: 500,
    },
    encounters: {
      minimumPerType: 3,
      weightPower: 2,
    },
    restHealRatio: 0.5,
    transitionFadeMs: 150,
  },
};
