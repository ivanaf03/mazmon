import { z } from 'zod';
import { SEPARATOR, filesIn, validate } from './readFiles.js';

const LEGENDS_FOLDER = 'legends/';
const STAGING_ID = /^[a-z][a-zA-Z]*$/;
const MAX_LINE_LENGTH = 130;

const sceneSchema = z.strictObject({
  staging: z.string().regex(STAGING_ID),
  title: z.string().min(1),
  line: z.string().min(1).max(MAX_LINE_LENGTH),
});

export const legendSchema = z.strictObject({
  pokemonId: z.number().int().positive(),
  environment: z.string().min(1),
  prompt: z.string().min(1),
  scenes: z.array(sceneSchema).min(1),
});

function legendProblem({ pokemonId, environment }, { pokemonById, environmentsById }) {
  if (!pokemonById.get(pokemonId)?.isExclusive)
    return `pokemonId: No exclusive Pokémon with id ${pokemonId}`;
  if (!environmentsById.get(environment)?.isExclusive)
    return `environment: No exclusive environment ${environment}`;
  return null;
}

export function readLegends(files, { pokemonById, environmentsById }, errors) {
  const legendsById = new Map();
  for (const [location, data] of filesIn(files, LEGENDS_FOLDER)) {
    const legend = validate(legendSchema, data, location, errors);
    if (!legend) continue;
    const problem = legendsById.has(legend.pokemonId)
      ? `pokemonId: Repeated legend ${legend.pokemonId}`
      : legendProblem(legend, { pokemonById, environmentsById });
    if (problem) errors.push(`${location}${SEPARATOR}${problem}`);
    else legendsById.set(legend.pokemonId, legend);
  }
  [...pokemonById.values()]
    .filter(({ id, isExclusive }) => isExclusive && !legendsById.has(id))
    .forEach(({ id }) => errors.push(`${LEGENDS_FOLDER}: Missing legend for Pokémon ${id}`));
  return legendsById;
}
