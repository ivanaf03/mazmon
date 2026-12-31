const ASSETS_ROOT = 'assets/';
const LOOP = -1;

export function tilesKeyOf({ id }) {
  return `scenery-${id}-tiles`;
}

export function sheetKeyOf({ id }) {
  return `scenery-${id}`;
}

export function queueSceneryTiles(load, scenery, tileSize) {
  load.spritesheet(tilesKeyOf(scenery), `${ASSETS_ROOT}${scenery.tiles}`, {
    frameWidth: tileSize,
    frameHeight: tileSize,
  });
}

export function loadScenery(scene, scenery, tileSize) {
  queueSceneryTiles(scene.load, scenery, tileSize);
  scene.load.image(sheetKeyOf(scenery), `${ASSETS_ROOT}${scenery.sheet}`);
}

export function frameNamed(scene, scenery, { name, art, index = 0 }) {
  const texture = scene.textures.get(sheetKeyOf(scenery));
  const frame = `${name}-${index}`;
  if (!texture.has(frame)) {
    const [x, y] = art.frames[index];
    texture.add(frame, 0, x, y, art.width, art.height);
  }
  return frame;
}

export function loopNamed(scene, { key, frames, frameMs }) {
  if (scene.anims.exists(key)) return key;
  scene.anims.create({ key, frames, duration: frameMs * frames.length, repeat: LOOP });
  return key;
}
