import Phaser from 'phaser';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { paintChamberGround } from './chamberGround.js';
import { environmentTones } from './environmentTones.js';
import { GROUND } from './groundKinds.js';
import { createShore, paintBorder, paintHazardFrame } from './hazardArt.js';
import { ROOM_DEPTHS, createObstacleArt } from './obstacleArt.js';
import { placeProps, placeWalls } from './sceneryProps.js';
import { loopNamed, sheetKeyOf } from './sceneryTextures.js';
import { readTilesetPixels } from './tilesetPixels.js';

const GROUND_KEY = 'chamber-ground';
const HAZARD_KEY = 'chamber-hazard';
const FLOOR_LAYER = 'floor';

function freshCanvas(scene, key, { width, height }) {
  if (scene.anims.exists(key)) scene.anims.remove(key);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.createCanvas(key, width, height);
}

function readFrame(scene, { scenery, hazard, index }) {
  const { width, height, frames } = hazard;
  const [x, y] = frames[index];
  const canvas = Phaser.Display.Canvas.CanvasPool.create2D(scene, width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const source = scene.textures.get(sheetKeyOf(scenery)).getSourceImage();
  context.clearRect(0, 0, width, height);
  context.drawImage(source, x, y, width, height, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  Phaser.Display.Canvas.CanvasPool.remove(canvas);
  return pixels;
}

function bakeHazard(scene, classes, { size, scenery, tones, art, isStill }) {
  const { hazard } = scenery;
  const count = isStill ? 1 : hazard.frames.length;
  const texture = freshCanvas(scene, HAZARD_KEY, {
    width: size.width,
    height: size.height * count,
  });
  const context = texture.getContext();
  const shore = createShore(classes, size, { hazard, art });
  for (let index = 0; index < count; index += 1) {
    const image = context.createImageData(size.width, size.height);
    const source = readFrame(scene, { scenery, hazard, index });
    paintHazardFrame(image, classes, { source, shore, tones, hazard, art });
    context.putImageData(image, 0, index * size.height);
    texture.add(index, 0, 0, index * size.height, size.width, size.height);
  }
  texture.refresh();
  return count;
}

function showHazard(scene, topLeft, { count, frameMs }) {
  const sprite = scene.add
    .sprite(topLeft.x, topLeft.y, HAZARD_KEY, 0)
    .setOrigin(0)
    .setDepth(ROOM_DEPTHS.hazard);
  if (count === 1) return;
  const frames = Array.from({ length: count }, (unused, frame) => ({ key: HAZARD_KEY, frame }));
  sprite.play(loopNamed(scene, { key: HAZARD_KEY, frames, frameMs }));
}

function bakeGround(scene, { size, scenery, ...settings }) {
  const texture = freshCanvas(scene, GROUND_KEY, size);
  const image = texture.getContext().createImageData(size.width, size.height);
  const classes = paintChamberGround(image, {
    ...settings,
    edges: scenery.edges,
    shores: scenery.shores,
  });
  if (scenery.hazard.border) paintBorder(classes, image, scenery.hazard.border);
  texture.putData(image, 0, 0);
  texture.refresh();
  return classes;
}

export function dressChamber(scene, { room, layers, layout, textureKey, art, chamber }) {
  const { model } = room;
  const { scenery } = chamber;
  const isStill = usesReducedEffects(scene);
  const size = { width: model.width * model.tileSize, height: model.height * model.tileSize };
  const pixels = readTilesetPixels(scene, textureKey, layout.tileSize);
  const tones = environmentTones(pixels, layout.tonePieces);
  const classes = bakeGround(scene, { size, scenery, model, layout, pixels, tones, art });
  const topLeft = room.toWorld({ x: 0, y: 0 });
  scene.add.image(topLeft.x, topLeft.y, GROUND_KEY).setOrigin(0).setDepth(ROOM_DEPTHS.floor);
  if (classes.includes(GROUND.hazard)) {
    const count = bakeHazard(scene, classes, { size, scenery, tones, art, isStill });
    showHazard(scene, topLeft, { count, frameMs: scenery.hazard.frameMs });
  }
  layers[FLOOR_LAYER].setVisible(false);
  layers[layout.breakableLayer].setVisible(false);
  layers[layout.outerLayer].setDepth(ROOM_DEPTHS.walls);
  placeWalls(scene, { scenery, room, layout });
  const covers = placeProps(scene, { chamber, room, isStill });
  createObstacleArt(scene, { room, layout, textureKey, art });
  return { tones, covers };
}
