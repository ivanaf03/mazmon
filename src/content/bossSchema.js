import { z } from 'zod';
import { FORMATION_SETTINGS, bossEffects } from './bossFormationSchema.js';
import { TYPE_IDS } from './schemas.js';

const PATTERN_ID = /^[a-z][a-zA-Z]*$/;
const PHASES = ['first', 'second'];
const MOMENT_IDS = ['intro', 'rage', 'defeat', 'triumph'];

const positive = z.number().positive();

function patternWith(formation, settings) {
  return z.strictObject({
    id: z.string().regex(PATTERN_ID),
    name: z.string().min(1),
    description: z.string().min(1),
    formation: z.literal(formation),
    power: positive,
    effects: bossEffects,
    phases: z.strictObject({ first: settings.nullable(), second: settings }),
  });
}

const bossPattern = z.discriminatedUnion(
  'formation',
  Object.entries(FORMATION_SETTINGS).map(([formation, settings]) =>
    patternWith(formation, settings),
  ),
);

function hasNoRepeats(list) {
  return new Set(list).size === list.length;
}

function coversPhases(patterns) {
  return PHASES.every((phase) => patterns.some((pattern) => pattern.phases[phase]));
}

export const bossPatternSetSchema = z.strictObject({
  type: z.enum(TYPE_IDS),
  name: z.string().min(1),
  patterns: z
    .array(bossPattern)
    .min(1)
    .refine((patterns) => hasNoRepeats(patterns.map(({ id }) => id)), 'Repeated pattern id')
    .refine(coversPhases, 'Both phases need a pattern'),
});

const phaseOverride = z.strictObject({
  waitMs: z.number().int().positive().optional(),
  moveSpeedRatio: z.number().min(0).max(1).optional(),
});

const typeCycle = z.strictObject({
  cycleMs: z.strictObject({
    first: z.number().int().positive(),
    second: z.number().int().positive(),
  }),
  wave: patternWith('ring', FORMATION_SETTINGS.ring).refine(
    ({ phases }) => phases.first !== null,
    'The type wave needs both phases',
  ),
});

const MAX_LINE_LENGTH = 60;
const speech = z.array(z.string().min(1).max(MAX_LINE_LENGTH)).min(1);
const bossLines = z.strictObject(Object.fromEntries(MOMENT_IDS.map((moment) => [moment, speech])));

export const bossSchema = z.strictObject({
  pokemonId: z.number().int().positive(),
  floors: z.array(z.number().int().positive()).min(1).refine(hasNoRepeats, 'Repeated floor'),
  phases: z
    .strictObject({ first: phaseOverride.optional(), second: phaseOverride.optional() })
    .default({}),
  typeCycle: typeCycle.optional(),
  lines: bossLines,
});
