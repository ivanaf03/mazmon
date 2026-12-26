import { z } from 'zod';
import { balance } from './balance.js';
import { sounds } from './sounds.js';

export const TYPE_IDS = [
  'normal',
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'ice',
  'dragon',
  'dark',
  'fairy',
];

export const RARITIES = ['common', 'uncommon', 'rare', 'veryRare', 'epic', 'legendary'];

export const SPRITE_STATUSES = ['missing', 'partial', 'complete'];

const BASE_STAT_NAMES = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];

const SOURCE_ANIMATIONS = ['Idle', 'Walk', 'Attack', 'Shoot', 'Charge', 'Hurt'];

const MIN_STAT = 1;
const MAX_STAT = 100;
const MAX_GENERATION = 9;
const MAX_TYPES = 2;

function indexInto(list) {
  return z
    .number()
    .int()
    .min(0)
    .max(list.length - 1)
    .transform((index) => list[index]);
}

function hasNoRepeats(list) {
  return new Set(list).size === list.length;
}

const stat = z.number().int().min(MIN_STAT).max(MAX_STAT);
const positiveInteger = z.number().int().positive();

const typeList = z
  .array(indexInto(TYPE_IDS))
  .min(1)
  .max(MAX_TYPES)
  .refine(hasNoRepeats, 'Repeated type');

const missingAnimationList = z
  .array(z.enum(SOURCE_ANIMATIONS).transform((name) => name.toLowerCase()))
  .default([]);

const evolutionTarget = z
  .tuple([positiveInteger, typeList])
  .transform(([id, types]) => ({ id, types }));

const evolutionList = z
  .array(evolutionTarget)
  .min(1)
  .refine((targets) => hasNoRepeats(targets.map(({ id }) => id)), 'Repeated evolution')
  .optional();

function toPokemon(record) {
  const [attack, health, defense, speed] = record.n;
  return {
    id: record.id,
    name: record.nombre,
    ...(record.en && { englishName: record.en }),
    generation: record.g,
    types: record.t,
    base: Object.fromEntries(BASE_STAT_NAMES.map((name, index) => [name, record.b[index]])),
    stats: { attack, health, defense, speed },
    rarity: record.r,
    spriteStatus: record.s,
    missingAnimations: record.f,
    evolutions: record.e ?? [],
    ...(record.c && { spriteFolder: record.c }),
  };
}

export const pokemonSchema = z
  .strictObject({
    id: positiveInteger,
    nombre: z.string().min(1),
    en: z.string().min(1).optional(),
    g: z.number().int().min(1).max(MAX_GENERATION),
    t: typeList,
    b: z.array(positiveInteger).length(BASE_STAT_NAMES.length),
    n: z.tuple([stat, stat, stat, stat]),
    r: indexInto(RARITIES),
    s: indexInto(SPRITE_STATUSES),
    f: missingAnimationList,
    c: z.string().min(1).optional(),
    e: evolutionList,
  })
  .transform(toPokemon);

const animationSchema = z.strictObject({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  frameWidth: positiveInteger,
  frameHeight: positiveInteger,
  durations: z.array(z.number().positive()).min(1),
});

export const spriteSchema = z.strictObject({
  id: positiveInteger,
  image: z.string().min(1),
  directions: z.literal([1, 4, 8]),
  animations: z.strictObject({
    idle: animationSchema,
    walk: animationSchema.optional(),
    attack: animationSchema.optional(),
    shoot: animationSchema.optional(),
    charge: animationSchema.optional(),
    hurt: animationSchema.optional(),
  }),
});

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const matchupList = z.array(z.enum(TYPE_IDS)).refine(hasNoRepeats, 'Repeated type');

function hasNoOverlap(type) {
  return type.weakAgainst.every((other) => !type.strongAgainst.includes(other));
}

const ENVIRONMENT_ID = /^[a-z]+$/;
const TILESET_PATH = /^tilesets\/[a-z]+\.png$/;

const bossTuning = {
  healthMultiplier: z.number().positive(),
  waitMultiplier: z.number().positive(),
};

const MAX_BOSSES = 2;

function hasRisingLevels({ first, last, boss }) {
  return first <= last && last <= boss;
}

const floorLevels = z
  .strictObject({ first: positiveInteger, last: positiveInteger, boss: positiveInteger })
  .refine(hasRisingLevels, 'Levels must rise from the first room to the boss');

const floorStrength = z
  .strictObject({ minimum: positiveInteger, maximum: positiveInteger.max(MAX_STAT) })
  .refine(({ minimum, maximum }) => minimum < maximum, 'Strength must go from low to high');

export const floorSchema = z.strictObject({
  id: positiveInteger,
  rooms: positiveInteger,
  levels: floorLevels,
  strength: floorStrength,
  guardians: z.number().int().min(0),
  environment: z.string().regex(ENVIRONMENT_ID),
  boss: z.strictObject({ count: positiveInteger.max(MAX_BOSSES), ...bossTuning }),
  finalBoss: z.strictObject({ pokemonId: positiveInteger, ...bossTuning }).optional(),
  news: z.array(z.string().min(1)).default([]),
});

const STONE_ID = /^[a-z-]+$/;
const STONE_PATH = /^stones\/[a-z-]+\.png$/;

export const stoneSchema = z.strictObject({
  id: z.string().regex(STONE_ID),
  name: z.string().min(1),
  type: z.enum(TYPE_IDS),
  image: z.string().regex(STONE_PATH),
});

export const ITEM_IDS = Object.freeze(['revive']);
const ITEM_PATH = /^items\/[a-z-]+\.png$/;

export const itemSchema = z.strictObject({
  id: z.enum(ITEM_IDS),
  name: z.string().min(1),
  image: z.string().regex(ITEM_PATH),
});

const MINIMUM_ENVIRONMENT_TYPES = 3;
const TERRAIN_EVENTS = Object.keys(balance.livingTerrain.kinds);

export const environmentSchema = z.strictObject({
  id: z.string().regex(ENVIRONMENT_ID),
  name: z.string().min(1),
  types: z
    .array(z.enum(TYPE_IDS))
    .min(MINIMUM_ENVIRONMENT_TYPES)
    .refine(hasNoRepeats, 'Repeated type'),
  tileset: z.string().regex(TILESET_PATH),
  music: z.enum(Object.keys(sounds.music)),
  event: z.enum(TERRAIN_EVENTS),
  hazard: z.enum(['water', 'lava', 'pit']),
});

export const typeSchema = z
  .strictObject({
    id: z.enum(TYPE_IDS),
    name: z.string().min(1),
    color: z.string().regex(HEX_COLOR),
    strongAgainst: matchupList,
    weakAgainst: matchupList,
    environment: z.string().regex(ENVIRONMENT_ID),
  })
  .refine(hasNoOverlap, {
    error: 'Strong and weak against the same type',
    path: ['weakAgainst'],
  });
