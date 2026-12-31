import { writeFileSync } from 'node:fs';
import { roomLayout } from '../src/content/roomLayout.js';
import { withSigil } from './biomeArt/arenaSigils.js';
import { drawBadlands } from './biomeArt/badlands.js';
import { drawCanyon } from './biomeArt/canyon.js';
import { drawCave } from './biomeArt/cave.js';
import { drawCoast } from './biomeArt/coast.js';
import { drawCrypt } from './biomeArt/crypt.js';
import { drawDusk } from './biomeArt/dusk.js';
import { drawForest } from './biomeArt/forest/index.js';
import { drawFoundry } from './biomeArt/foundry.js';
import { drawGarden } from './biomeArt/garden.js';
import { drawLair } from './biomeArt/lair.js';
import { drawMeadow } from './biomeArt/meadow.js';
import { drawPeaks } from './biomeArt/peaks.js';
import { drawPowerplant } from './biomeArt/powerplant/index.js';
import { drawRuins } from './biomeArt/ruins.js';
import { drawSnow } from './biomeArt/snow.js';
import { SPECIALS } from './biomeArt/special/index.js';
import { drawSwamp } from './biomeArt/swamp.js';
import { drawThicketBiome } from './biomeArt/thicket.js';
import { drawVolcano } from './biomeArt/volcano.js';
import { packSheet } from './biomeArt/packSheet.js';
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

const BIOMES = {
  badlands: drawBadlands,
  canyon: drawCanyon,
  cave: drawCave,
  coast: drawCoast,
  crypt: drawCrypt,
  dusk: drawDusk,
  forest: drawForest,
  foundry: drawFoundry,
  garden: drawGarden,
  lair: drawLair,
  meadow: drawMeadow,
  peaks: drawPeaks,
  powerplant: drawPowerplant,
  ruins: drawRuins,
  snow: drawSnow,
  swamp: drawSwamp,
  thicket: drawThicketBiome,
  volcano: drawVolcano,
  ...SPECIALS,
};
const wanted = process.argv.slice(2);

for (const [id, draw] of Object.entries(BIOMES)) {
  if (wanted.length > 0 && !wanted.includes(id)) continue;
  const biome = withSigil(draw());
  const { edges, shores = edges } = biome;
  const manifest = { id, edges, shores, tiles: writeTiles(biome), ...writeSheet(biome) };
  writeFileSync(`${MANIFESTS}${id}.json`, `${JSON.stringify(manifest, null, JSON_INDENT)}\n`);
}
