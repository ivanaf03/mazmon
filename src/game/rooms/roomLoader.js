import Phaser from 'phaser';
import { assembleRoom } from '../../core/rooms/assembly.js';
import { readTemplate } from '../../core/rooms/template.js';
import { isWalkable, withPieces } from '../../core/rooms/tiles.js';
import { dressRoom } from './roomArt.js';
import { roomFrameOf } from './roomFrame.js';
import { applyPieces } from './tileChanges.js';

const ASSETS_ROOT = 'assets/';
const COLLIDING = { collides: true };

function keysFor(room, environment) {
  return { map: `room-${room.id}`, tileset: `tileset-${environment.id}` };
}

export function loadRoom(scene, { room, environment }) {
  const keys = keysFor(room, environment);
  if (!scene.cache.tilemap.exists(keys.map)) {
    scene.load.tilemapTiledJSON(keys.map, structuredClone(room.map));
  }
  if (!scene.textures.exists(keys.tileset)) {
    scene.load.image(keys.tileset, `${ASSETS_ROOT}${environment.tileset}`);
  }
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

function releaseAssets(scene, keys) {
  scene.cache.tilemap.remove(keys.map);
  scene.textures.remove(keys.tileset);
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
  const keys = keysFor(room, environment);
  const map = scene.make.tilemap({ key: keys.map });
  const tileset = map.addTilesetImage(layout.tilesetName, keys.tileset);
  const frame = roomFrameOf(layout);
  const origin = { x: frame.x, y: frame.y };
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
      releaseAssets(scene, keys);
    },
  };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, handle.destroy);
  handle.tones = dressRoom(scene, { room: handle, layers, layout, textureKey: keys.tileset, art });
  return handle;
}
