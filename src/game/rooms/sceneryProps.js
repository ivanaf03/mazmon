import { EMPTY_PIECE, pieceAt } from '../../core/rooms/tiles.js';
import { ROOM_DEPTHS } from './obstacleArt.js';
import { frameNamed, loopNamed, sheetKeyOf } from './sceneryTextures.js';

const HALF = 2;
const LOOP_STAGGER = 5;
const JOINED_SHAPES = 16;
const JOIN_SIDES = [
  { bit: 1, x: 0, y: -1 },
  { bit: 2, x: 1, y: 0 },
  { bit: 4, x: 0, y: 1 },
  { bit: 8, x: -1, y: 0 },
];

function occupancyOf(props, scenery) {
  const names = new Map();
  props.forEach(({ prop, x, y }) => {
    const { width, height } = scenery.props[prop].footprint;
    for (let index = 0; index < width * height; index += 1) {
      names.set(`${x + (index % width)},${y + Math.floor(index / width)}`, prop);
    }
  });
  return names;
}

function framesFor(art, { prop, x, y }, names) {
  if (!art.joins) return art.frames.map((unused, index) => index);
  const friends = [prop, ...art.joins];
  const shape = JOIN_SIDES.filter((side) =>
    friends.includes(names.get(`${x + side.x},${y + side.y}`)),
  ).reduce((sum, { bit }) => sum + bit, 0);
  const phases = art.frames.length / JOINED_SHAPES;
  return Array.from({ length: phases }, (unused, phase) => phase * JOINED_SHAPES + shape);
}

function depthOf({ layer }, base) {
  if (layer === 'tall') return base;
  return layer === 'wall' ? ROOM_DEPTHS.fixtures : ROOM_DEPTHS.props;
}

function placeProp(scene, placed, { scenery, room, names, isStill }) {
  const { prop, x, y } = placed;
  const art = scenery.props[prop];
  const { tileSize } = room.model;
  const base = room.toWorld({
    x: (x + art.footprint.width / HALF) * tileSize,
    y: (y + art.footprint.height) * tileSize,
  });
  const key = sheetKeyOf(scenery);
  const indexes = framesFor(art, placed, names);
  const frames = indexes.map((index) => frameNamed(scene, scenery, { name: prop, art, index }));
  const left = Math.round(base.x - art.width / HALF);
  const top = base.y + art.drop - art.height;
  const sprite = scene.add
    .sprite(left, top, key, frames[0])
    .setOrigin(0)
    .setDepth(depthOf(art, base.y));
  const placedSprite = { sprite, base: base.y, isTall: art.layer === 'tall' };
  if (isStill || frames.length === 1 || !art.frameMs) return placedSprite;
  const loop = loopNamed(scene, {
    key: `${key}-${prop}-${indexes[0]}`,
    frames: frames.map((frame) => ({ key, frame })),
    frameMs: art.frameMs,
  });
  const startFrame = art.joins ? 0 : (x * LOOP_STAGGER + y) % frames.length;
  sprite.play({ key: loop, startFrame });
  return placedSprite;
}

export function placeProps(scene, { chamber, room, isStill }) {
  const { scenery, props } = chamber;
  const names = occupancyOf(props, scenery);
  return props
    .map((placed) => placeProp(scene, placed, { scenery, room, names, isStill }))
    .filter(({ isTall }) => isTall);
}

export function placeWalls(scene, { scenery, room, layout }) {
  const key = sheetKeyOf(scenery);
  const origin = room.toWorld({ x: 0, y: 0 });
  const add = (name, art, { x, y }) =>
    scene.add
      .image(origin.x + x, origin.y + y, key, frameNamed(scene, scenery, { name, art }))
      .setOrigin(0)
      .setDepth(ROOM_DEPTHS.fixtures - 1);
  add('walls', scenery.walls, { x: 0, y: 0 });
  const plugs = Object.entries(scenery.plugs).map(([side, art]) => ({
    door: layout.doors[side],
    image: add(`plug-${side}`, art, art),
  }));
  function showPlugs(model) {
    plugs.forEach(({ door, image }) => {
      const [{ x, y }] = door.tiles;
      const piece = pieceAt(model, layout.outerLayer, x, y);
      image.setVisible(piece !== EMPTY_PIECE && ![door.open, door.closed].includes(piece));
    });
  }
  showPlugs(room.model);
  room.onChange(showPlugs);
}
