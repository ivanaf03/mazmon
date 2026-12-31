import Phaser from 'phaser';
import { assembleRoom } from '../../core/rooms/assembly.js';
import { readTemplate } from '../../core/rooms/template.js';
import { isWalkable, withPieces } from '../../core/rooms/tiles.js';
import { biomeTextureKey } from '../assets/biomeTiles.js';
import { dressChamber } from './chamberArt.js';
import { dressRoom } from './roomArt.js';
import { roomFrameOf } from './roomFrame.js';
import { fillSurroundings } from './roomSurroundings.js';
import { loadScenery, tilesKeyOf } from './sceneryTextures.js';
import { applyPieces } from './tileChanges.js';

const COLLIDING = { collides: true };

const mapKeyOf = (room) => `room-${room.id}`;

export function loadRoom(scene, { room }) {
  const key = mapKeyOf(room);
  if (!scene.cache.tilemap.exists(key)) {
    scene.load.tilemapTiledJSON(key, structuredClone(room.map));
  }
  if (room.scenery) loadScenery(scene, room.scenery, room.map.tilewidth);
}

function createLayers(map, tileset, { layout, origin }) {
  return Object.fromEntries(
    layout.tileLayers.map((name) => {
      const layer = map.createLayer(name, tileset, origin.x, origin.y);
      layer.setCollisionByProperty(COLLIDING);
      return [name, layer];
    }),
  );
}

function applyAssembly(layers, tileset, changes) {
  Object.entries(layers).forEach(([name, layer]) =>
    applyPieces(
      layer,
      tileset,
      changes.filter((change) => change.layer === name),
    ),
  );
}

function blocksActor(model, actor, tile) {
  return !isWalkable(model, tile.x, tile.y, actor.movementMode);
}

export function createRoom(scene, { room, environment, layout, build, art }) {
  const mapKey = mapKeyOf(room);
  const textureKey = room.scenery ? tilesKeyOf(room.scenery) : biomeTextureKey(environment);
  const map = scene.make.tilemap({ key: mapKey });
  const tileset = map.addTilesetImage(layout.tilesetName, textureKey);
  const frame = roomFrameOf(layout);
  const origin = { x: frame.x, y: frame.y };
  fillSurroundings(scene, { frame, layout, textureKey });
  const layers = createLayers(map, tileset, { layout, origin });
  const colliders = [];
  const listeners = new Set();
  const { pieces, rules, progress, roll } = build;
  const assembly = assembleRoom(readTemplate(room.map, layout), { pieces, rules, progress }, roll);
  applyAssembly(layers, tileset, assembly.changes);
  let model = assembly.room;
  scene.physics.world.setBounds(origin.x, origin.y, map.widthInPixels, map.heightInPixels);

  const handle = {
    tones: null,
    covers: [],
    hazard: environment.hazard,
    get model() {
      return model;
    },
    toLocal: (point) => ({ x: point.x - origin.x, y: point.y - origin.y }),
    toWorld: (point) => ({ x: point.x + origin.x, y: point.y + origin.y }),
    change(layerName, changes) {
      model = withPieces(model, layerName, changes);
      applyPieces(layers[layerName], tileset, changes);
      listeners.forEach((listener) => listener(model, layerName, changes));
    },
    onChange(listener) {
      listeners.add(listener);
    },
    collideWith(target) {
      Object.values(layers).forEach((layer) => {
        const stops = (actor, tile) => blocksActor(model, actor, tile);
        colliders.push(scene.physics.add.collider(target, layer, null, stops));
      });
    },
    destroy() {
      colliders.forEach((collider) => collider.destroy());
      listeners.clear();
      map.destroy();
      scene.cache.tilemap.remove(mapKey);
    },
  };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, handle.destroy);
  const stage = { room: handle, layers, layout, textureKey, art };
  const dressed = room.scenery
    ? dressChamber(scene, { ...stage, chamber: room })
    : dressRoom(scene, stage);
  Object.assign(handle, dressed);
  return handle;
}
