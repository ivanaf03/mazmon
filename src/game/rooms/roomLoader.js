import Phaser from 'phaser';
import { readTemplate } from '../../core/rooms/template.js';
import { withPieces } from '../../core/rooms/tiles.js';
import { SIDE_PANEL_WIDTH } from '../ui/theme.js';
import { applyPieces } from './tileChanges.js';
import { VIEW } from '../ui/viewport.js';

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

function centeredOrigin(scene, map) {
  return {
    x: SIDE_PANEL_WIDTH + (VIEW.width - SIDE_PANEL_WIDTH - map.widthInPixels) / 2,
    y: (VIEW.height - map.heightInPixels) / 2,
  };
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

export function createRoom(scene, { room, environment, layout }) {
  const keys = keysFor(room, environment);
  const map = scene.make.tilemap({ key: keys.map });
  const tileset = map.addTilesetImage(layout.tilesetName, keys.tileset);
  const origin = centeredOrigin(scene, map);
  const layers = createLayers(map, tileset, { layout, origin });
  const colliders = [];
  const listeners = new Set();
  let model = readTemplate(room.map, layout);
  scene.physics.world.setBounds(origin.x, origin.y, map.widthInPixels, map.heightInPixels);

  const handle = {
    get model() {
      return model;
    },
    toLocal: (point) => ({ x: point.x - origin.x, y: point.y - origin.y }),
    toWorld: (point) => ({ x: point.x + origin.x, y: point.y + origin.y }),
    change(layerName, changes) {
      model = withPieces(model, layerName, changes);
      applyPieces(layers[layerName], tileset, changes);
      listeners.forEach((listener) => listener(model));
    },
    onChange(listener) {
      listeners.add(listener);
    },
    collideWith(target) {
      Object.values(layers).forEach((layer) => {
        colliders.push(scene.physics.add.collider(target, layer));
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
  return handle;
}
