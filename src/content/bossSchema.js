import { z } from 'zod';
import { effectSchema } from './attackSchema.js';
import { balance } from './balance.js';
import { TYPE_IDS } from './schemas.js';

const FORBIDDEN_BOSS_EFFECTS = ['stun', 'chain'];
const MAX_DEGREES = 360;

const positive = z.number().positive();
const milliseconds = z.number().int().positive();
const count = z.number().int().positive();
const degrees = z.number().min(0).max(MAX_DEGREES);
const warning = z.number().int().min(balance.boss.minimumWarningMs);

const timing = {
  waves: count,
  intervalMs: milliseconds,
  warnMs: warning,
};

const lingerSchema = z.strictObject({
  durationMs: milliseconds,
  tickMs: milliseconds,
  power: positive,
});

const shotSchema = z.strictObject({ speed: positive, radius: positive, range: positive });

const burstSchema = z.strictObject({ count, radius: positive });

const LAYOUTS_WITH_DISTANCE = ['player', 'petals'];
const GRID_LAYOUT = 'grid';

function hasLayoutFields(settings) {
  if (settings.layout !== GRID_LAYOUT && settings.count === undefined) return false;
  return !LAYOUTS_WITH_DISTANCE.includes(settings.layout) || settings.distance !== undefined;
}

const FORMATION_SETTINGS = {
  scatter: z
    .strictObject({
      ...timing,
      layout: z.enum(['random', 'player', 'grid', 'petals']),
      count: count.optional(),
      radius: positive,
      distance: positive.optional(),
      linger: lingerSchema.optional(),
    })
    .refine(
      hasLayoutFields,
      'Layouts random, player and petals need count; player and petals need distance',
    ),
  bands: z.strictObject({
    ...timing,
    orientation: z.enum(['vertical', 'horizontal', 'alternate']),
    width: positive,
    period: positive,
    shift: z.number().min(0),
  }),
  spokes: z.strictObject({ ...timing, count, width: positive, turnDegrees: degrees }),
  dash: z.strictObject({
    ...timing,
    width: positive,
    impactRadius: positive,
    maxLength: positive,
    dashMs: milliseconds,
  }),
  ring: z.strictObject({
    ...timing,
    count,
    spacingMs: z.number().int().min(0),
    speed: positive,
    thickness: positive,
    innerRadius: positive,
    maxRadius: positive,
    gapDegrees: degrees,
    gapShiftDegrees: degrees,
  }),
  cone: z.strictObject({ ...timing, count, angleDegrees: degrees, range: positive }),
  spiral: z.strictObject({
    ...timing,
    landingRadius: positive,
    arms: count,
    volleys: count,
    volleyGapMs: milliseconds,
    turnDegrees: degrees,
    shot: shotSchema,
    burst: burstSchema.optional(),
  }),
  ambush: z.strictObject({
    ...timing,
    landingRadius: positive,
    distance: positive,
    slashRange: positive,
    slashDegrees: degrees,
  }),
  trail: z.strictObject({ ...timing, radius: positive }),
  volley: z.strictObject({
    ...timing,
    count,
    spreadDegrees: degrees,
    gapDegrees: degrees,
    passesObstacles: z.boolean(),
    shot: shotSchema,
  }),
  copy: z.strictObject({ source: z.enum(['leader', 'cycle']) }),
};

export const FORMATIONS = Object.keys(FORMATION_SETTINGS);

function hasUniqueIds(effects) {
  return new Set(effects.map((effect) => effect.id)).size === effects.length;
}

function hasNoForbiddenEffects(effects) {
  return effects.every((effect) => !FORBIDDEN_BOSS_EFFECTS.includes(effect.id));
}

const bossEffects = z
  .array(effectSchema)
  .default([])
  .refine(hasUniqueIds, 'Repeated effect')
  .refine(hasNoForbiddenEffects, `Bosses can't use ${FORBIDDEN_BOSS_EFFECTS.join(' or ')}`);

function patternWith(formation, settings) {
  return z.strictObject({
    type: z.enum(TYPE_IDS),
    name: z.string().min(1),
    formation: z.literal(formation),
    power: positive,
    effects: bossEffects,
    description: z.strictObject({ first: z.string().min(1), second: z.string().min(1) }),
    phases: z.strictObject({ first: settings, second: settings }),
  });
}

export const bossPatternSchema = z.discriminatedUnion(
  'formation',
  Object.entries(FORMATION_SETTINGS).map(([formation, settings]) =>
    patternWith(formation, settings),
  ),
);

const phaseOverride = z.strictObject({
  waitMs: milliseconds.optional(),
  moveSpeedRatio: z.number().min(0).max(1).optional(),
});

function hasNoRepeats(list) {
  return new Set(list).size === list.length;
}

export const bossSchema = z.strictObject({
  pokemonId: z.number().int().positive(),
  floors: z.array(z.number().int().positive()).min(1).refine(hasNoRepeats, 'Repeated floor'),
  phases: z
    .strictObject({ first: phaseOverride.optional(), second: phaseOverride.optional() })
    .default({}),
});
