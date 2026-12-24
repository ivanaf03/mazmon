import { z } from 'zod';
import { roomLayout } from './roomLayout.js';

const CLASS_PROPERTY = 'class';
const NAME_PROPERTY = 'name';

const layerNames = [...roomLayout.tileLayers, roomLayout.spawnLayer];

function hasLayerOrder(layers) {
  return layers.map((layer) => layer.name).join() === layerNames.join();
}

function propertyOf(properties, name) {
  return properties.find((property) => property.name === name)?.value;
}

function hasName(properties) {
  const name = propertyOf(properties, NAME_PROPERTY);
  return typeof name === 'string' && name.length > 0;
}

const layerSchema = z.looseObject({
  name: z.string(),
  type: z.enum(['tilelayer', 'objectgroup']),
  encoding: z.literal('csv', { error: 'Layers must be saved as CSV' }).optional(),
  compression: z.undefined({ error: 'Layers must not be compressed' }).optional(),
});

const tilesetSchema = z.looseObject({
  name: z.literal(roomLayout.tilesetName),
  firstgid: z.number().int().positive(),
  tiles: z.array(z.looseObject({ id: z.number().int().min(0) })).default([]),
});

const propertySchema = z.looseObject({ name: z.string(), value: z.unknown() });

export const roomSchema = z.looseObject({
  width: z.literal(roomLayout.widthInTiles),
  height: z.literal(roomLayout.heightInTiles),
  tilewidth: z.literal(roomLayout.tileSize),
  tileheight: z.literal(roomLayout.tileSize),
  layers: z.array(layerSchema).refine(hasLayerOrder, `Layers must be ${layerNames.join(', ')}`),
  tilesets: z.array(tilesetSchema).length(1),
  properties: z
    .array(propertySchema)
    .refine(
      (properties) => roomLayout.roomClasses.includes(propertyOf(properties, CLASS_PROPERTY)),
      `Property ${CLASS_PROPERTY} must be ${roomLayout.roomClasses.join(', ')}`,
    )
    .refine(hasName, `Property ${NAME_PROPERTY} must be the room name shown to the player`),
});

export function roomPropertiesOf(map) {
  return {
    roomClass: propertyOf(map.properties, CLASS_PROPERTY),
    name: propertyOf(map.properties, NAME_PROPERTY),
  };
}
