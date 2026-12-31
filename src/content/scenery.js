import { z } from 'zod';
import { readFolder } from './readFiles.js';
import { roomLayout } from './roomLayout.js';

const SCENERY_FOLDER = 'scenery/';
const SCENERY_PATH = /^scenery\/[a-z-]+\.png$/;
const EDGE_STYLES = ['organic', 'straight'];
const PROP_LAYERS = ['flat', 'tall', 'wall'];

const size = z.number().int().positive();
const color = z.number().int().min(0);
const position = z.number().int().min(0);

const framesShape = {
  width: size,
  height: size,
  frames: z.array(z.tuple([position, position])).min(1),
};

const animatedShape = { ...framesShape, frameMs: size.optional() };

const hazardSchema = z.strictObject({
  ...animatedShape,
  bank: size,
  foam: color.optional(),
  border: z.strictObject({ colors: z.array(color).min(1), width: size }).optional(),
});

const propSchema = z.strictObject({
  ...animatedShape,
  footprint: z.strictObject({ width: size, height: size }),
  layer: z.enum(PROP_LAYERS),
  drop: z.number().int().default(0),
  spansHazard: z.boolean().default(false),
  joins: z.array(z.string()).optional(),
});

const plugSchema = z.strictObject({ ...framesShape, x: position, y: position });

const scenerySchema = z.strictObject({
  id: z.string().min(1),
  edges: z.enum(EDGE_STYLES),
  shores: z.enum(EDGE_STYLES),
  tiles: z.string().regex(SCENERY_PATH),
  sheet: z.string().regex(SCENERY_PATH),
  walls: z.strictObject(framesShape),
  plugs: z.record(z.enum(Object.keys(roomLayout.doors)), plugSchema),
  hazard: hazardSchema,
  props: z.record(z.string(), propSchema),
});

export function readScenery(files, errors) {
  const entries = readFolder(files, SCENERY_FOLDER, scenerySchema, errors);
  return new Map([...entries].map(([id, entry]) => [id, entry.value]));
}
