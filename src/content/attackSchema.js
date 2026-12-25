import { z } from 'zod';
import { TYPE_IDS } from './schemas.js';

const ATTACK_ID = /^[a-z][a-zA-Z]*$/;
const MAX_DEGREES = 360;
const MAX_SPREAD_DEGREES = 180;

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
  statusEffect('weaken', { damageMultiplier: fraction }),
  statusEffect('rend', { damageTakenMultiplier: z.number().gt(1).max(2) }),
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

const projectileSettings = z.strictObject({
  speed: positive,
  radius: positive,
  count: count.default(1),
  spreadDegrees: z.number().min(0).max(MAX_SPREAD_DEGREES).default(0),
  pierce: z.number().int().min(0).default(0),
  homingTurnRate: z.number().min(0).default(0),
});

const streamSettings = z.strictObject({
  speed: positive,
  radius: positive,
  droplets: count,
  durationMs: milliseconds,
});

const coneSettings = z.strictObject({ angleDegrees: positive.max(MAX_DEGREES) });

const meleeSettings = z.strictObject({ arcDegrees: positive.max(MAX_DEGREES) });

const zoneSettings = z.strictObject({
  durationMs: milliseconds,
  tickMs: milliseconds,
  power: positive,
});

const areaSettings = z.strictObject({
  origin: z.enum(['self', 'target']),
  radius: positive,
  zone: zoneSettings.optional(),
});

const beamSettings = z.strictObject({ width: positive });

const commonFields = {
  id: z.string().regex(ATTACK_ID),
  name: z.string().min(1),
  type: z.enum(TYPE_IDS),
  power: positive,
  cooldownMs: milliseconds,
  range: positive,
  critChance: chance.optional(),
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
  attackWith('cone', coneSettings, reachingObstacles),
  attackWith('melee', meleeSettings, reachingObstacles),
  attackWith('area', areaSettings, reachingObstacles),
  attackWith('beam', beamSettings, travelingObstacles),
]);
