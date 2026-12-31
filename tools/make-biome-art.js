import { writeFileSync } from 'node:fs';
import { roomLayout } from '../src/content/roomLayout.js';
import { drawForest } from './biomeArt/forest/index.js';
import { packSheet } from './biomeArt/packSheet.js';
import { drawPowerplant } from './biomeArt/powerplant/index.js';
import { composeTiles } from './biomeArt/tileSheet.js';
import { writeCanvas } from './capsuleArt/pixelCanvas.js';

const ASSETS = 'public/assets/';
const MANIFESTS = 'src/content/scenery/';
const JSON_INDENT = 2;
const { floorBlock, pathBlock, tileCount } = roomLayout.chamber;

function writeTiles({ id, floor, path, pieces }) {
  const file = `scenery/${id}-tiles.png`;
  const blocks = { [floorBlock]: floor, [pathBlock]: path };
  writeCanvas(`${ASSETS}${file}`, composeTiles({ pieces, blocks, count: tileCount }));
  return file;
}

function placedFrames(frames, places) {
  const [{ width, height }] = frames;
  return { width, height, frames: frames.map((frame) => Object.values(places.get(frame))) };
}

function writeSheet({ id, frame, hazard, props }) {
  const file = `scenery/${id}.png`;
  const canvases = [
    frame.walls,
    ...frame.plugs.map(({ canvas }) => canvas),
    ...hazard.frames,
    ...Object.values(props).flatMap(({ frames }) => frames),
  ];
  const { sheet, places } = packSheet(canvases);
  writeCanvas(`${ASSETS}${file}`, sheet);
  const plugs = frame.plugs.map(({ side, x, y, canvas }) => [
    side,
    { x, y, ...placedFrames([canvas], places) },
  ]);
  return {
    sheet: file,
    walls: placedFrames([frame.walls], places),
    plugs: Object.fromEntries(plugs),
    hazard: { ...hazard, ...placedFrames(hazard.frames, places) },
    props: Object.fromEntries(
      Object.entries(props).map(([name, prop]) => [
        name,
        { ...prop, ...placedFrames(prop.frames, places) },
      ]),
    ),
  };
}

for (const biome of [drawForest(), drawPowerplant()]) {
  const { id, edges } = biome;
  const manifest = { id, edges, tiles: writeTiles(biome), ...writeSheet(biome) };
  writeFileSync(`${MANIFESTS}${id}.json`, `${JSON.stringify(manifest, null, JSON_INDENT)}\n`);
}
