import { z } from 'zod';
import { TYPE_IDS } from './schemas.js';

export const REQUIRED_ITEM_IDS = Object.freeze(['revive']);
const ITEM_RARITIES = ['common', 'rare', 'epic', 'legendary'];

const ITEM_ID = /^[a-z-]+$/;
const ITEM_PATH = /^items\/[a-z-]+\.png$/;
const BERRY_PATH = /^berries\/[a-z-]+\.png$/;
const TREE_PATH = /^trees\/[a-z-]+\.gif$/;

const multiplier = z.number().positive();
const share = z.number().positive().max(1);
const milliseconds = z.number().int().positive();
const distance = z.number().positive();
const count = z.number().int().positive();
const type = z.enum(TYPE_IDS);
const ailment = z.enum([
  'burn',
  'toxin',
  'slow',
  'freeze',
  'stun',
  'paralyze',
  'weaken',
  'rend',
  'webbed',
]);

const holderTypes = z.array(type).min(1);

function kinOf(fields) {
  const overrides = Object.entries(fields).map(([name, schema]) => [name, schema.optional()]);
  return z.strictObject({ types: holderTypes, ...Object.fromEntries(overrides) });
}

function effect(id, fields = {}) {
  return z.strictObject({
    id: z.literal(id),
    ...fields,
    forTypes: holderTypes.optional(),
    kin: kinOf(fields).optional(),
  });
}

const heldEffectSchema = z.discriminatedUnion('id', [
  effect('typePower', { type, multiplier }),
  effect('typesPower', { types: z.array(type).min(2), multiplier }),
  effect('effectivePower', { multiplier }),
  effect('power', { multiplier }),
  effect('critChance', { bonus: share }),
  effect('critDamage', { multiplier }),
  effect('cooldown', { multiplier }),
  effect('speed', { multiplier }),
  effect('resist', { multiplier }),
  effect('evolvingResist', { multiplier }),
  effect('regen', { healthRatio: share, everyMs: milliseconds }),
  effect('typeRegen', { type, healthRatio: share, everyMs: milliseconds }),
  effect('typeWear', { type, healthRatio: share, everyMs: milliseconds }),
  effect('healOnHit', { healthRatio: share, restMs: milliseconds }),
  effect('recoil', { healthRatio: share, restMs: milliseconds }),
  effect('lifesteal', { share }),
  effect('stunOnHit', { chance: share, durationMs: milliseconds, restMs: milliseconds }),
  effect('thorns', { healthRatio: share }),
  effect('rage', { multiplier, durationMs: milliseconds }),
  effect('endure', { protectionMs: milliseconds }),
  effect('shield'),
  effect('terrainGuard'),
  effect('healing', { multiplier }),
  effect('experience', { multiplier }),
  effect('benchExperience', { share }),
  effect('maxHealth', { bonus: share }),
  effect('attack', { bonus: share }),
  effect('defense', { bonus: share }),
  effect('swapStats'),
  effect('immunity', { statuses: z.array(ailment).min(1) }),
  effect('ailmentDuration', { multiplier }),
  effect('healOnWeakness', { healthRatio: share, restMs: milliseconds }),
  effect('executePower', { healthRatio: share, multiplier }),
  effect('openingPower', { multiplier }),
  effect('distancePower', { bonus: share, distance }),
  effect('closePower', { multiplier, distance }),
  effect('ailingPower', { multiplier }),
  effect('desperatePower', { bonus: share }),
  effect('streakPower', { step: share, bonus: share, restMs: milliseconds }),
  effect('teamPower', { bonus: share }),
  effect('entryPower', { multiplier, durationMs: milliseconds }),
  effect('neverResisted'),
  effect('homing', { turnRate: z.number().positive() }),
  effect('reach', { multiplier }),
  effect('echo', { chance: share, delayMs: milliseconds }),
  effect('burnOnHit', {
    chance: share,
    power: z.number().positive(),
    tickMs: milliseconds,
    durationMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('slowOnHit', {
    chance: share,
    speedMultiplier: share,
    durationMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('chainOnHit', { chance: share, targets: count, radius: distance, damageRatio: share }),
  effect('link', { damageRatio: share, radius: distance }),
  effect('discharge', {
    hits: count,
    healthRatio: share,
    radius: distance,
    delayMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('explodeOnKill', { healthRatio: share, radius: distance, delayMs: milliseconds }),
  effect('poolOnKill', {
    type,
    power: z.number().positive(),
    radius: distance,
    tickMs: milliseconds,
    durationMs: milliseconds,
  }),
  effect('chainOnKill', {
    healthRatio: share,
    targets: count,
    radius: distance,
    delayMs: milliseconds,
  }),
  effect('healOnKill', { healthRatio: share }),
  effect('rechargeOnKill'),
  effect('capture', { healthRatio: share, delayMs: milliseconds }),
  effect('surgeOnKill', { multiplier, speedMultiplier: multiplier, durationMs: milliseconds }),
  effect('shockwave', {
    radius: distance,
    speed: distance,
    durationMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('vanish', {
    speedMultiplier: multiplier,
    durationMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('barrier', { restMs: milliseconds }),
  effect('dodge', { chance: share }),
  effect('eject', { healthRatio: share }),
  effect('coinOnClear', { chance: share }),
  effect('healOnClear', { healthRatio: share }),
  effect('reviveOnClear', { healthRatio: share, teamRatio: share }),
  effect('float'),
  effect('pierce', { extra: count }),
  effect('phasing'),
  effect('weaknessType'),
  effect('splitOnHit', {
    count,
    spreadDegrees: z.number().positive().max(360),
    powerRatio: share,
    speed: distance,
    radius: distance,
    range: distance,
    restMs: milliseconds,
  }),
  effect('timeLock', {
    hits: count,
    windowMs: milliseconds,
    durationMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('tide', {
    hits: count,
    healthRatio: share,
    radius: distance,
    speed: distance,
    durationMs: milliseconds,
    delayMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('splice', { powerRatio: share }),
  effect('orbit', {
    count,
    radius: distance,
    size: distance,
    healthRatio: share,
    periodMs: milliseconds,
    restMs: milliseconds,
  }),
  effect('meteor', { shots: count, healthRatio: share, radius: distance, delayMs: milliseconds }),
  effect('spreadBurnOnKill', { targets: count, radius: distance }),
  effect('crystalShell', {
    restMs: milliseconds,
    shards: count,
    power: z.number().positive(),
    speed: distance,
    radius: distance,
    range: distance,
  }),
  effect('bloomOnKill', {
    healthRatio: share,
    lifeMs: milliseconds,
    radius: distance,
    boostMultiplier: multiplier,
    boostMs: milliseconds,
  }),
  effect('reflect', { restMs: milliseconds, powerMultiplier: multiplier }),
  effect('slashOnFire', {
    powerRatio: share,
    speed: distance,
    radius: distance,
    range: distance,
  }),
  effect('inflictedDuration', { multiplier }),
  effect('blunderPower', { multiplier }),
  effect('evolvingPower', { multiplier }),
  effect('preventEvolution'),
  effect('cleanse', { everyMs: milliseconds }),
  effect('healOnHurt', { healthRatio: share, restMs: milliseconds }),
  effect('entrySpeed', { multiplier, durationMs: milliseconds }),
]);

export const itemSchema = z
  .strictObject({
    id: z.string().regex(ITEM_ID),
    name: z.string().min(1),
    image: z.string().regex(ITEM_PATH),
    rarity: z.enum(ITEM_RARITIES).optional(),
    effects: z.array(heldEffectSchema).min(1).optional(),
    isExclusive: z.boolean().default(false),
  })
  .refine(({ rarity, effects }) => (rarity === undefined) === (effects === undefined), {
    message: 'Held items need a rarity, and only they have one',
    path: ['rarity'],
  });

export const berrySchema = z.strictObject({
  id: z.string().regex(ITEM_ID),
  name: z.string().min(1),
  image: z.string().regex(BERRY_PATH),
  tree: z.string().regex(TREE_PATH),
  effects: z.array(heldEffectSchema).min(1),
});
