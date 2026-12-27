import { z } from 'zod';
import { effectSchema } from './attackSchema.js';
import { balance } from './balance.js';

const FORBIDDEN_BOSS_EFFECTS = [
  'stun',
  'chain',
  'paralyze',
  'stagger',
  'evade',
  'brace',
  'rampage',
];
const MAX_DEGREES = 360;

const positive = z.number().positive();
const notNegative = z.number().min(0);
const milliseconds = z.number().int().positive();
const count = z.number().int().positive();
const fraction = z.number().positive().max(1);
const degrees = z.number().min(0).max(MAX_DEGREES);
const warning = z.number().int().min(balance.boss.minimumWarningMs);

const timing = {
  waves: count,
  intervalMs: milliseconds,
  warnMs: warning,
};

function hasUniqueIds(effects) {
  return new Set(effects.map((effect) => effect.id)).size === effects.length;
}

function hasNoForbiddenEffects(effects) {
  return effects.every((effect) => !FORBIDDEN_BOSS_EFFECTS.includes(effect.id));
}

export const bossEffects = z
  .array(effectSchema)
  .default([])
  .refine(hasUniqueIds, 'Repeated effect')
  .refine(hasNoForbiddenEffects, `Bosses can't use ${FORBIDDEN_BOSS_EFFECTS.join(' or ')}`);

const linger = z
  .strictObject({
    durationMs: milliseconds,
    tickMs: milliseconds,
    power: notNegative,
    effects: bossEffects,
  })
  .refine(({ power, effects }) => power > 0 || effects.length > 0, 'Needs power or effects')
  .optional();

const shot = z.strictObject({ speed: positive, radius: positive, range: positive });

const radialShots = {
  arms: count,
  turnDegrees: degrees,
  volleys: count,
  volleyGapMs: milliseconds,
  shot,
};

const ringWave = {
  speed: positive,
  thickness: positive,
  innerRadius: positive,
  maxRadius: positive,
  gapDegrees: degrees,
};

const LAYOUTS_WITH_COUNT = ['random', 'player', 'petals'];
const LAYOUTS_WITH_DISTANCE = ['player', 'petals'];

function hasLayoutFields({ layout, ...settings }) {
  if (LAYOUTS_WITH_COUNT.includes(layout) && settings.count === undefined) return false;
  return !LAYOUTS_WITH_DISTANCE.includes(layout) || settings.distance !== undefined;
}

const COPY = z.strictObject({ source: z.enum(['leader', 'cycle']) });

export const FORMATION_SETTINGS = {
  scatter: z
    .strictObject({
      ...timing,
      layout: z.enum(['random', 'player', 'grid', 'petals', 'mirror']),
      count: count.optional(),
      radius: positive,
      distance: positive.optional(),
      linger,
    })
    .refine(
      hasLayoutFields,
      'Layouts random, player and petals need count; player and petals need distance',
    ),
  bands: z.strictObject({
    ...timing,
    orientation: z.enum(['vertical', 'horizontal', 'alternate', 'grid']),
    width: positive,
    period: positive,
    shift: notNegative,
    linger,
  }),
  spokes: z.strictObject({ ...timing, count, width: positive, turnDegrees: degrees, linger }),
  dash: z.strictObject({
    ...timing,
    width: positive,
    impactRadius: positive,
    maxLength: positive,
    dashMs: milliseconds,
    linger,
  }),
  ring: z.strictObject({
    ...timing,
    ...ringWave,
    count,
    spacingMs: z.number().int().min(0),
    gapShiftDegrees: degrees,
  }),
  cone: z.strictObject({
    ...timing,
    count,
    angleDegrees: degrees,
    range: positive,
    turnDegrees: degrees.optional(),
    linger,
  }),
  spiral: z.strictObject({
    ...timing,
    ...radialShots,
    landingRadius: positive,
    burst: z.strictObject({ count, radius: positive }).optional(),
  }),
  ambush: z.strictObject({
    ...timing,
    landingRadius: positive,
    distance: positive,
    slashRange: positive,
    slashDegrees: degrees,
  }),
  trail: z.strictObject({ ...timing, radius: positive, linger }),
  volley: z.strictObject({
    ...timing,
    count,
    spreadDegrees: degrees,
    gapDegrees: degrees,
    passesObstacles: z.boolean(),
    shot,
  }),
  march: z.strictObject({
    ...timing,
    stepMs: milliseconds,
    orientation: z.enum(['vertical', 'horizontal', 'alternate']),
    sides: z.enum(['one', 'both']),
    width: positive,
    safeWidth: positive.optional(),
    gapWidth: positive.optional(),
    gapDrift: notNegative.optional(),
    linger,
  }),
  leap: z.strictObject({ ...timing, ...ringWave, landingRadius: positive }),
  ricochet: z.strictObject({
    ...timing,
    bounces: count,
    width: positive,
    dashMs: milliseconds,
    linger,
  }),
  slashes: z.strictObject({
    ...timing,
    count,
    width: positive,
    length: positive.optional(),
    diveMs: milliseconds.optional(),
  }),
  implosion: z.strictObject({
    ...timing,
    rings: count,
    thickness: positive,
    safeRadius: positive,
    stepMs: milliseconds,
    collapses: z.boolean(),
    linger,
  }),
  curtain: z.strictObject({
    ...timing,
    spacing: positive,
    gapWidth: positive,
    gapDrift: notNegative,
    from: z
      .array(z.enum(['left', 'right', 'top', 'bottom']))
      .min(1)
      .optional(),
    shot,
  }),
  creep: z.strictObject({
    ...timing,
    lines: count,
    length: count,
    stepMs: milliseconds,
    spacing: positive,
    radius: positive,
    spreadDegrees: degrees,
    linger,
  }),
  orbit: z.strictObject({
    ...timing,
    rings: count,
    count,
    radius: positive,
    distance: positive,
    turnDegrees: degrees,
  }),
  roamers: z.strictObject({
    ...timing,
    count,
    radius: positive,
    stride: positive,
    homes: z.boolean(),
    linger,
  }),
  clones: z.strictObject({
    ...timing,
    ...radialShots,
    decoys: count,
    distance: positive,
    landingRadius: positive,
  }),
  cocoon: z.strictObject({
    ...radialShots,
    warnMs: warning,
    holdMs: milliseconds,
    shellRatio: fraction,
    healRatio: fraction,
  }),
  copy: COPY,
};
