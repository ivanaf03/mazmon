import { z } from 'zod';
import { FORMATION_SETTINGS, bossEffects } from './bossFormationSchema.js';
import { TYPE_IDS } from './schemas.js';

const PATTERN_ID = /^[a-z][a-zA-Z]*$/;
const PHASES = ['first', 'second'];
const MOMENT_IDS = ['intro', 'hurt', 'hit', 'rage', 'weak', 'defeat', 'triumph'];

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

const LINE_LIMITS = { length: 60, minimum: 5, maximum: 10 };
const speech = z.array(z.string().min(1).max(LINE_LIMITS.length)).min(1);

function hasFairAmount(lines) {
  const count = Object.values(lines).flat().length;
  return count >= LINE_LIMITS.minimum && count <= LINE_LIMITS.maximum;
}

const bossLines = z
  .strictObject(Object.fromEntries(MOMENT_IDS.map((moment) => [moment, speech])))
  .refine(hasFairAmount, `A boss has ${LINE_LIMITS.minimum} to ${LINE_LIMITS.maximum} lines`);

export const bossSchema = z.strictObject({
  pokemonId: z.number().int().positive(),
  floors: z.array(z.number().int().positive()).min(1).refine(hasNoRepeats, 'Repeated floor'),
  phases: z
    .strictObject({ first: phaseOverride.optional(), second: phaseOverride.optional() })
    .default({}),
  lines: bossLines,
});
