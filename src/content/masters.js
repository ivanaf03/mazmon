import { z } from 'zod';
import { strikeSchema } from './attackSchema.js';
import { SEPARATOR, filesIn, validate } from './readFiles.js';

const MASTERS_FOLDER = 'masters/';
const MAX_LINE_LENGTH = 130;
const OPENING_GAP_MS = 0;

const milliseconds = z.number().int().positive();

const masterSchema = z.strictObject({
  pokemonId: z.number().int().positive(),
  line: z.string().min(1).max(MAX_LINE_LENGTH),
  warningMs: milliseconds,
  strikes: z
    .array(
      z.strictObject({
        gapMs: milliseconds.optional(),
        times: z.number().int().positive().default(1),
        attack: strikeSchema,
      }),
    )
    .min(1),
});

function strikesOf({ pokemonId, strikes }) {
  return strikes.flatMap(({ gapMs = OPENING_GAP_MS, times, attack }, index) => {
    const strike = { gapMs, attack: { ...attack, id: `master${pokemonId}-${index}` } };
    return Array.from({ length: times }, () => strike);
  });
}

function masterProblem({ pokemonId, strikes }, { pokemonById, mastersById }) {
  if (!pokemonById.has(pokemonId)) return `pokemonId: No Pokémon with id ${pokemonId}`;
  if (mastersById.has(pokemonId)) return `pokemonId: Repeated master ${pokemonId}`;
  const needsGap = strikes.some(
    ({ gapMs, times }, index) => gapMs === undefined && (index > 0 || times > 1),
  );
  return needsGap ? 'strikes: Every strike after the first needs gapMs' : null;
}

export function readMasters(files, pokemonById, errors) {
  const mastersById = new Map();
  for (const [location, data] of filesIn(files, MASTERS_FOLDER)) {
    const master = validate(masterSchema, data, location, errors);
    if (!master) continue;
    const problem = masterProblem(master, { pokemonById, mastersById });
    if (problem) errors.push(`${location}${SEPARATOR}${problem}`);
    else mastersById.set(master.pokemonId, { ...master, strikes: strikesOf(master) });
  }
  return mastersById;
}
