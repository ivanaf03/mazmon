import { z } from 'zod';
import { ACTIONS, BINDABLE_KEYS, hasUniqueKeys } from '../controls/keyBindings.js';
import { REWARD_KINDS } from '../dungeon/rewards.js';
import { RUN_RESULTS } from '../stats/playerStats.js';
import { FLOOR_USES } from './runState.js';
import { MIGRATIONS } from './saveMigrations.js';

export const SAVE_KINDS = Object.freeze({
  collection: 'collection',
  run: 'run',
  settings: 'settings',
  hints: 'hints',
});

export const SAVE_STATUS = Object.freeze({ ok: 'ok', empty: 'empty', corrupt: 'corrupt' });

const UINT32_MAX = 4294967295;
const NUMERIC_KEY = /^\d+$/;

const count = z.number().int().nonnegative();
const cellList = z.array(count);
const ratio = z.number().min(0).max(1);
const amount = z.number().nonnegative();
const pokemonId = z.number().int().positive();
const usesSchema = z.record(z.string(), count);

const healthSchema = z.object({
  current: z.number().nonnegative(),
  max: z.number().positive(),
  minimum: z.number().nonnegative(),
  invulnerableUntil: z.number(),
});

const memberSchema = z.object({
  pokemonId,
  level: z.number().int().positive(),
  experience: amount,
  health: healthSchema,
  statuses: z.record(z.string(), z.looseObject({})),
  cooldowns: z.array(z.number()),
  heldItem: z.string().nullable(),
  heldBerry: z.string().nullable(),
});

const teamSchema = z
  .object({
    members: z.array(memberSchema).min(1),
    leader: count,
    switchReadyAt: z.number(),
  })
  .refine((team) => team.leader < team.members.length, { message: 'Leader out of range' });

const dropSchema = z.object({ kind: z.enum(Object.values(REWARD_KINDS)), id: z.string() });

const runSchema = z.object({
  seed: z.number().int().min(0).max(UINT32_MAX),
  floor: z.number().int().positive(),
  currentRoom: count,
  visited: cellList,
  cleared: cellList,
  broken: z.record(z.string().regex(NUMERIC_KEY), z.array(count)),
  alliesDecided: cellList,
  restUsed: z.boolean(),
  used: z.array(z.enum(Object.values(FLOOR_USES))),
  harvested: z.array(z.string()),
  team: teamSchema,
  roster: z.array(pokemonId).min(1),
  rolls: z.record(z.string(), z.number().int()),
  coinCells: cellList,
  bag: usesSchema,
  drops: z.record(z.string().regex(NUMERIC_KEY), z.array(dropSchema)),
  evolved: z.array(pokemonId),
  stats: z.object({
    defeated: count,
    recruited: count,
    bosses: count,
    champions: count,
    highestLevel: count,
    evolutions: count,
    stones: count,
    damageDealt: amount,
    damageTaken: amount,
  }),
  elapsedMs: amount,
});

const legacyRunSchema = z.looseObject({
  seed: z.number().int().min(0).max(UINT32_MAX),
  floor: z.number().int().positive(),
  roster: z.array(pokemonId).min(1),
  evolved: z.array(pokemonId),
  stats: z.looseObject({}),
  elapsedMs: amount,
});

const historySchema = z.object({
  result: z.enum(Object.values(RUN_RESULTS)),
  floor: z.number().int().positive(),
  elapsedMs: amount,
  defeated: count,
  recruited: count,
  starterId: pokemonId.nullable(),
  seed: z.number().int().min(0).max(UINT32_MAX),
  endedAt: amount,
});

const playerStatsSchema = z.object({
  runs: count,
  wins: count,
  abandoned: count,
  bestFloor: count,
  bestTimeMs: amount.nullable(),
  bestWin: z.object({ elapsedMs: amount, starterId: pokemonId }).nullable(),
  playTimeMs: amount,
  defeated: count,
  recruited: count,
  bosses: count,
  champions: count,
  damageDealt: amount,
  damageTaken: amount,
  creatureUses: usesSchema,
  typeUses: usesSchema,
  highestLevel: count,
  evolutions: count,
  stones: count,
  creatureEvolutions: usesSchema,
  history: z.array(historySchema),
});

const keysSchema = z
  .object(Object.fromEntries(ACTIONS.map((action) => [action, z.enum(BINDABLE_KEYS)])))
  .refine(hasUniqueKeys, { message: 'Two actions share a key' });

const FORMATS = {
  [SAVE_KINDS.collection]: {
    version: 7,
    schema: z.object({
      recruited: z.record(z.string().regex(NUMERIC_KEY), z.literal(true)),
      stats: playerStatsSchema,
      wallet: z.object({ earned: count, spent: count }),
      capsule: z.object({
        seed: z.number().int().min(0).max(UINT32_MAX),
        pulls: count,
        obtained: z.array(pokemonId),
      }),
    }),
    migrations: MIGRATIONS.collection,
  },
  [SAVE_KINDS.run]: {
    version: 13,
    schema: z.union([
      z.object({ run: runSchema, entrySide: z.string().nullable() }),
      z.object({ legacyRun: legacyRunSchema }),
    ]),
    migrations: MIGRATIONS.run,
  },
  [SAVE_KINDS.settings]: {
    version: 4,
    schema: z.object({
      musicVolume: ratio,
      effectsVolume: ratio,
      screenShake: z.boolean(),
      flashes: z.boolean(),
      reducedEffects: z.boolean(),
      largerText: z.boolean(),
      highContrast: z.boolean(),
      cursor: z.string(),
      keys: keysSchema,
    }),
    migrations: MIGRATIONS.settings,
  },
  [SAVE_KINDS.hints]: {
    version: 1,
    schema: z.object({ seen: z.array(z.string()) }),
    migrations: MIGRATIONS.hints,
  },
};

const envelopeSchema = z.object({ version: z.number().int().positive(), data: z.unknown() });
const EMPTY = Object.freeze({ status: SAVE_STATUS.empty, data: null });
const CORRUPT = Object.freeze({ status: SAVE_STATUS.corrupt, data: null });

function readEnvelope(raw) {
  try {
    return envelopeSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}

function migrate(format, envelope) {
  if (envelope.version > format.version) return null;
  try {
    return format.migrations
      .slice(envelope.version - 1)
      .reduce((data, upgrade) => upgrade(data), envelope.data);
  } catch {
    return null;
  }
}

export function parseSave(kind, raw) {
  if (raw === null) return EMPTY;
  const envelope = readEnvelope(raw);
  if (!envelope) return CORRUPT;
  const format = FORMATS[kind];
  const migrated = migrate(format, envelope);
  if (migrated === null) return CORRUPT;
  const result = format.schema.safeParse(migrated);
  return result.success ? { status: SAVE_STATUS.ok, data: result.data } : CORRUPT;
}

export function serializeSave(kind, data) {
  return JSON.stringify({ version: FORMATS[kind].version, data });
}
