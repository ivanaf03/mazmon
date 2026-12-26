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
  statusEffect('slow', { speedMultiplier: fraction }),
  statusEffect('stun', {}),
  statusEffect('paralyze', { chance: fraction }),
  statusEffect('weaken', { damageMultiplier: fraction }),
  statusEffect('rend', { damageTakenMultiplier: z.number().gt(1).max(2) }),
  z.strictObject({ id: z.literal('stagger'), delayMs: milliseconds }),
  z.strictObject({ id: z.literal('push'), speed: positive, durationMs: milliseconds }),
  z.strictObject({ id: z.literal('heal'), ratio: fraction }),
  z.strictObject({
    id: z.literal('chain'),
    targets: count,
    radius: positive,
    damageRatio: fraction,
  }),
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

const projectileSettings = z.strictObject({
  ...flightSettings,
  count: count.default(1),
  homingTurnRate: z.number().min(0).default(0),
  returns: z.boolean().default(false),
  exclusive: z.boolean().default(false),
  rehitMs: milliseconds.optional(),
  pull: pullSettings.optional(),
  shards: shardSettings.optional(),
});

const streamSettings = z.strictObject({
  ...flightSettings,
  droplets: count,
  durationMs: milliseconds,
});

const zoneSettings = z.strictObject({
  durationMs: milliseconds,
  tickMs: milliseconds,
  power: positive,
});

const lobSettings = z.strictObject({
  radius: positive,
  flightMs: milliseconds,
  arcHeight: positive,
  exclusive: z.boolean().default(false),
  zone: zoneSettings,
});

const dashSettings = z.strictObject({ radius: positive, durationMs: milliseconds });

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

const beamSettings = z.strictObject({ width: positive });

const commonFields = {
  id: z.string().regex(ATTACK_ID),
  name: z.string().min(1),
  type: z.enum(TYPE_IDS),
  power: positive,
  cooldownMs: milliseconds,
  range: positive,
  critChance: chance.optional(),
  impact: fraction.default(1),
  expectedHits: positive.default(1),
  effects: z.array(effectSchema).default([]).refine(hasUniqueIds, 'Repeated effect'),
};

const travelingObstacles = z.enum(['block', 'pass', 'break']);
const reachingObstacles = z.enum(['block', 'pass']);

function attackWith(shape, settings, obstacles) {
  return z.strictObject({ ...commonFields, shape: z.literal(shape), obstacles, settings });
}

export const attackSchema = z.discriminatedUnion('shape', [
  attackWith('projectile', projectileSettings, travelingObstacles),
  attackWith('stream', streamSettings, travelingObstacles),
  attackWith('lob', lobSettings, reachingObstacles),
  attackWith('dash', dashSettings, reachingObstacles),
  attackWith('fissure', fissureSettings, reachingObstacles),
  attackWith('shadowStep', shadowStepSettings, reachingObstacles),
  attackWith('wave', waveSettings, reachingObstacles),
  attackWith('beam', beamSettings, travelingObstacles),
]);
