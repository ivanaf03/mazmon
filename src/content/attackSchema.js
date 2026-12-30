import { z } from 'zod';
import { TYPE_IDS } from './schemas.js';

const ATTACK_ID = /^[a-z][a-zA-Z]*$/;
const MAX_DEGREES = 360;

const positive = z.number().positive();
const milliseconds = z.number().int().positive();
const fraction = z.number().positive().max(1);
const chance = z.number().min(0).max(1);
const count = z.number().int().positive();

function statusEffect(id, fields) {
  return z.strictObject({ id: z.literal(id), durationMs: milliseconds, ...fields });
}

export const effectSchema = z.discriminatedUnion('id', [
  statusEffect('burn', { tickMs: milliseconds, power: positive }),
  statusEffect('toxin', {
    tickMs: milliseconds,
    power: positive,
    maxStacks: z.number().int().min(2),
    burstMultiplier: positive,
  }),
  statusEffect('slow', { speedMultiplier: fraction }),
  statusEffect('freeze', {
    hits: z.number().int().min(2),
    windowMs: milliseconds,
    restMs: milliseconds,
  }),
  statusEffect('stun', {}),
  statusEffect('paralyze', { chance: fraction }),
  statusEffect('weaken', { damageMultiplier: fraction }),
  statusEffect('rend', { damageTakenMultiplier: z.number().gt(1).max(2) }),
  statusEffect('webbed', { vulnerabilityMultiplier: z.number().gt(1).max(2) }),
  z.strictObject({ id: z.literal('stagger'), delayMs: milliseconds }),
  z.strictObject({ id: z.literal('push'), speed: positive, durationMs: milliseconds }),
  z.strictObject({ id: z.literal('heal'), ratio: fraction }),
  z.strictObject({
    id: z.literal('chain'),
    targets: count,
    radius: positive,
    damageRatio: fraction,
  }),
  statusEffect('evade', {}),
  statusEffect('brace', {}),
  z.strictObject({ id: z.literal('rampage') }),
]);

function hasUniqueIds(effects) {
  return new Set(effects.map((effect) => effect.id)).size === effects.length;
}

const flightSettings = {
  speed: positive,
  radius: positive,
  endRadius: positive.optional(),
  spreadDegrees: z.number().min(0).max(MAX_DEGREES).default(0),
  pierce: z.number().int().min(0).default(0),
};

const pullSettings = z.strictObject({ radius: positive, speed: positive });

const shardSettings = z.strictObject({
  count,
  spreadDegrees: z.number().min(0).max(MAX_DEGREES),
  powerRatio: fraction,
  speed: positive,
  radius: positive,
  range: positive,
});

const bounceSettings = z.strictObject({
  count,
  powerMultiplier: z.number().min(1),
  growth: z.number().min(0),
});

const requiredEffects = z.array(effectSchema).min(1).refine(hasUniqueIds, 'Repeated effect');

const zoneFields = {
  durationMs: milliseconds,
  tickMs: milliseconds,
  maxActive: count,
  effects: requiredEffects,
};

const webSettings = z.strictObject({ ...zoneFields, radius: positive });

const recallSettings = z.strictObject({
  hoverMs: milliseconds,
  speed: positive,
  range: positive,
  effects: requiredEffects,
});

const leadShotSettings = z.strictObject({
  radius: positive,
  powerMultiplier: z.number().gt(1),
  matchesWeakness: z.boolean(),
});

const projectileSettings = z.strictObject({
  ...flightSettings,
  count: count.default(1),
  leadShot: leadShotSettings.optional(),
  homingTurnRate: z.number().min(0).default(0),
  rehitMs: milliseconds.optional(),
  pull: pullSettings.optional(),
  shards: shardSettings.optional(),
  bounces: bounceSettings.optional(),
  web: webSettings.optional(),
  flightMultiplier: z.number().gt(1).optional(),
  recall: recallSettings.optional(),
});

const streamSettings = z.strictObject({
  ...flightSettings,
  droplets: count,
  durationMs: milliseconds,
});

const bombSettings = z.strictObject({
  count: z.number().int().min(2),
  spacing: positive,
  staggerMs: milliseconds,
});

const lobSettings = z.strictObject({
  radius: positive,
  flightMs: milliseconds,
  arcHeight: positive,
  bombs: bombSettings,
  zone: z.strictObject(zoneFields),
});

const uniqueEffects = z.array(effectSchema).default([]).refine(hasUniqueIds, 'Repeated effect');

const comboFinisher = z.strictObject({
  every: z.number().int().min(2),
  windowMs: milliseconds,
  power: positive,
  effects: uniqueEffects,
  settings: z.strictObject({ slamRadius: positive }),
});

const enemyChain = z.strictObject({
  gapMs: milliseconds,
  powerRatio: fraction,
  withoutEffects: z.array(z.string().min(1)),
});

const executeRule = z.strictObject({
  healthRatio: fraction,
  damageMultiplier: z.number().gt(1),
});

const dashSettings = z.strictObject({
  radius: positive,
  durationMs: milliseconds,
  slamRadius: positive.optional(),
});

const fissureSettings = z.strictObject({
  radius: positive,
  spacing: positive,
  stepMs: milliseconds,
});

const shadowStepSettings = z.strictObject({
  slashRange: positive,
  arcDegrees: positive.max(MAX_DEGREES),
});

const waveSettings = z.strictObject({ durationMs: milliseconds, erasesShots: z.boolean() });

const commonFields = {
  id: z.string().regex(ATTACK_ID),
  name: z.string().min(1),
  type: z.enum(TYPE_IDS),
  power: positive,
  cooldownMs: milliseconds,
  range: positive,
  critChance: chance.optional(),
  execute: executeRule.optional(),
  impact: fraction.default(1),
  expectedHits: positive.default(1),
  effects: uniqueEffects,
};

const travelingObstacles = z.enum(['block', 'pass', 'break']);
const reachingObstacles = z.enum(['block', 'pass']);

function attackWith(shape, settings, obstacles, ownFields = {}) {
  return z.strictObject({
    ...commonFields,
    ...ownFields,
    shape: z.literal(shape),
    obstacles,
    settings,
  });
}

export const attackSchema = z.discriminatedUnion('shape', [
  attackWith('projectile', projectileSettings, travelingObstacles),
  attackWith('stream', streamSettings, travelingObstacles),
  attackWith('lob', lobSettings, reachingObstacles),
  attackWith('dash', dashSettings, reachingObstacles, {
    finisher: comboFinisher.optional(),
    chain: enemyChain.optional(),
  }),
  attackWith('fissure', fissureSettings, reachingObstacles),
  attackWith('shadowStep', shadowStepSettings, reachingObstacles),
  attackWith('wave', waveSettings, reachingObstacles),
]);

const OWN_FIELDS = { id: true, name: true, cooldownMs: true };

export const strikeSchema = z.discriminatedUnion(
  'shape',
  attackSchema.options.map((option) => option.omit(OWN_FIELDS)),
);
