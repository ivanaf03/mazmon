export const balance = {
  room: {
    width: 400,
    height: 240,
    wallThickness: 15,
    floorColor: 0x2b2b3a,
    wallColor: 0x6b6b80,
  },
  player: {
    pokemonId: 4,
    invulnerabilityMs: 500,
    fireCooldownMs: 250,
    knockback: { speed: 180, durationMs: 120 },
  },
  enemy: {
    pokemonId: 19,
    contactPower: 20,
    knockback: { speed: 140, durationMs: 100 },
    spawnOffsetX: 120,
    spawnOffsetY: -50,
  },
  actor: {
    feet: { width: 12, height: 6, belowCenter: 5 },
    hurtRadius: 11,
    fallbackSpriteSize: 24,
  },
  projectile: {
    radius: 2,
    speed: 220,
    poolSize: 20,
    power: 10,
    color: 0xffeb3b,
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
    flashColor: 0xffffff,
    flashMs: 80,
    shakeMs: 100,
    shakeIntensity: 0.003,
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
};
