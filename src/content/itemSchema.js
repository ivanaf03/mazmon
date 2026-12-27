import { z } from 'zod';
import { TYPE_IDS } from './schemas.js';

export const REQUIRED_ITEM_IDS = Object.freeze(['revive']);

const ITEM_ID = /^[a-z-]+$/;
const ITEM_PATH = /^items\/[a-z-]+\.png$/;
const BERRY_PATH = /^berries\/[a-z-]+\.png$/;
const TREE_PATH = /^trees\/[a-z-]+\.gif$/;

const multiplier = z.number().positive();
const share = z.number().positive().max(1);
const amount = z.number().int().positive();
const milliseconds = z.number().int().positive();
const type = z.enum(TYPE_IDS);
const ailment = z.enum(['burn', 'slow', 'stun', 'paralyze', 'weaken', 'rend']);

function effect(id, fields = {}) {
  return z.strictObject({ id: z.literal(id), ...fields });
}

const heldEffectSchema = z.discriminatedUnion('id', [
  effect('typePower', { type, multiplier }),
  effect('effectivePower', { multiplier }),
  effect('power', { multiplier }),
  effect('critChance', { bonus: share }),
  effect('cooldown', { multiplier }),
  effect('speed', { multiplier }),
  effect('resist', { multiplier }),
  effect('evolvingResist', { multiplier }),
  effect('regen', { amount, everyMs: milliseconds }),
  effect('typeRegen', { type, amount, everyMs: milliseconds }),
  effect('typeWear', { type, amount, everyMs: milliseconds }),
  effect('healOnHit', { amount, restMs: milliseconds }),
  effect('recoil', { healthRatio: share, restMs: milliseconds }),
  effect('stunOnHit', { chance: share, durationMs: milliseconds, restMs: milliseconds }),
  effect('thorns', { amount }),
  effect('rage', { multiplier, durationMs: milliseconds }),
  effect('endure', { protectionMs: milliseconds }),
  effect('shield'),
  effect('terrainGuard'),
  effect('healing', { multiplier }),
  effect('experience', { multiplier }),
  effect('benchExperience', { share }),
  effect('maxHealth', { amount }),
  effect('attack', { amount }),
  effect('defense', { amount }),
  effect('immunity', { statuses: z.array(ailment).min(1) }),
  effect('ailmentDuration', { multiplier }),
  effect('healOnWeakness', { amount, restMs: milliseconds }),
]);

export const itemSchema = z.strictObject({
  id: z.string().regex(ITEM_ID),
  name: z.string().min(1),
  image: z.string().regex(ITEM_PATH),
  effects: z.array(heldEffectSchema).min(1).optional(),
});

export const berrySchema = z.strictObject({
  id: z.string().regex(ITEM_ID),
  name: z.string().min(1),
  image: z.string().regex(BERRY_PATH),
  tree: z.string().regex(TREE_PATH),
  effects: z.array(heldEffectSchema).min(1),
});
