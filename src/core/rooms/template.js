const EMPTY_GID = 0;
const EMPTY_PIECE = -1;
const CLASS_PROPERTY = 'class';

function propertiesToObject(properties = []) {
  return Object.fromEntries(properties.map((property) => [property.name, property.value]));
}

function layerNamed(map, name) {
  return map.layers.find((layer) => layer.name === name);
}

function piecesOf(layer, firstGid) {
  return layer.data.map((gid) => (gid === EMPTY_GID ? EMPTY_PIECE : gid - firstGid));
}

function spawnOf(object, tileSize) {
  return {
    name: object.name,
    x: object.x,
    y: object.y,
    tileX: Math.floor(object.x / tileSize),
    tileY: Math.floor(object.y / tileSize),
  };
}

export function readTemplate(map, layout) {
  const [tileset] = map.tilesets;
  const tileSize = map.tilewidth;
  const pieces = Object.fromEntries(
    (tileset.tiles ?? []).map((tile) => [tile.id, propertiesToObject(tile.properties)]),
  );
  const layers = Object.fromEntries(
    layout.tileLayers.map((name) => [name, piecesOf(layerNamed(map, name), tileset.firstgid)]),
  );
  const objects = layerNamed(map, layout.spawnLayer)?.objects ?? [];
  return {
    width: map.width,
    height: map.height,
    tileSize,
    roomClass: propertiesToObject(map.properties)[CLASS_PROPERTY],
    pieces,
    layers,
    spawns: objects.map((object) => spawnOf(object, tileSize)),
    rules: {
      tileLayers: layout.tileLayers,
      attackLayers: layout.attackLayers,
      outerLayer: layout.outerLayer,
      breakableLayer: layout.breakableLayer,
      interior: layout.interior,
      doors: layout.doors,
    },
  };
}
