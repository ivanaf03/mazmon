import { roomClassOf, roomNameOf } from '../../src/core/rooms/template.js';

const TILE_LAYER = 'tilelayer';
const OBJECT_LAYER = 'objectgroup';
const CSV_ENCODING = 'csv';

function checkSize(map, layout) {
  const errors = [];
  if (map.width !== layout.widthInTiles || map.height !== layout.heightInTiles) {
    errors.push(`size: ${map.width}x${map.height}, expected ${layout.widthInTiles}x${layout.heightInTiles}`);
  }
  if (map.tilewidth !== layout.tileSize || map.tileheight !== layout.tileSize) {
    errors.push(`tile size: ${map.tilewidth}x${map.tileheight}, expected ${layout.tileSize}`);
  }
  if (map.infinite) errors.push('size: infinite maps are not allowed');
  return errors;
}

function checkTileLayer(layer, layout) {
  const errors = [];
  if (layer.type !== TILE_LAYER) errors.push(`${layer.name}: must be a tile layer`);
  if ((layer.encoding && layer.encoding !== CSV_ENCODING) || layer.compression) {
    errors.push(`${layer.name}: must be saved as CSV, without compression`);
  }
  const expected = layout.widthInTiles * layout.heightInTiles;
  if (!Array.isArray(layer.data) || layer.data.length !== expected) {
    errors.push(`${layer.name}: must hold ${expected} tiles`);
  }
  return errors;
}

function checkLayers(map, layout) {
  const expected = [...layout.tileLayers, layout.spawnLayer];
  const names = (map.layers ?? []).map((layer) => layer.name);
  if (names.join() !== expected.join()) {
    return [`layers: found [${names.join(', ')}], expected [${expected.join(', ')}]`];
  }
  const errors = map.layers.slice(0, -1).flatMap((layer) => checkTileLayer(layer, layout));
  if (map.layers.at(-1).type !== OBJECT_LAYER) errors.push(`${layout.spawnLayer}: must be an object layer`);
  return errors;
}

function checkTileset(map, layout) {
  const tilesets = map.tilesets ?? [];
  if (tilesets.length !== 1) return [`tileset: expected exactly one, found ${tilesets.length}`];
  const [tileset] = tilesets;
  if (tileset.source) return [`tileset: must be embedded, not the external ${tileset.source}`];
  if (tileset.name !== layout.tilesetName) {
    return [`tileset: named "${tileset.name}", expected "${layout.tilesetName}"`];
  }
  return [];
}

function checkProperties(map, layout) {
  const errors = [];
  const roomClass = roomClassOf(map);
  if (!layout.roomClasses.includes(roomClass)) {
    errors.push(`class: "${roomClass ?? ''}" is not one of ${layout.roomClasses.join(', ')}`);
  }
  const name = roomNameOf(map);
  if (typeof name !== 'string' || name.length === 0) {
    errors.push('name: the map needs a "name" property with the name shown to the player');
  }
  return errors;
}

export function checkStructure(map, layout) {
  return [
    ...checkSize(map, layout),
    ...checkLayers(map, layout),
    ...checkTileset(map, layout),
    ...checkProperties(map, layout),
  ];
}
