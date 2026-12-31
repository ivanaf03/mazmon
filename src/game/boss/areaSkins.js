import Phaser from 'phaser';
import { ELEMENT_TEXTURE } from '../assets/attackArt.js';
import {
  ELEMENT_BLOCK,
  ELEMENT_BODY_FRAMES,
  ELEMENT_CELLS,
  ELEMENT_SHEET,
  ELEMENT_TILE,
  ELEMENT_TYPES,
} from '../attacks/art/elementGeometry.js';

const PAGE = 0;
const CORNERS = 4;
const NO_MESH = Object.freeze({ paint() {}, hide() {} });

function snapped(values) {
  return Math.floor(Math.min(...values) / ELEMENT_TILE) * ELEMENT_TILE;
}

function pushPatch({ vertices, indices }, patch, cell) {
  const left = snapped(patch.map(({ x }) => x));
  const top = snapped(patch.map(({ y }) => y));
  const first = vertices.length / CORNERS;
  patch.forEach(({ x, y }) =>
    vertices.push(
      x,
      y,
      (cell.x + x - left) / ELEMENT_SHEET.width,
      1 - (cell.y + y - top) / ELEMENT_SHEET.height,
    ),
  );
  indices.push(first, first + 1, first + 2, PAGE, first, first + 2, first + 3, PAGE);
}

function createSkin(scene, depth) {
  const mesh = scene.add.mesh2d(0, 0, ELEMENT_TEXTURE, [], []).setOrigin(0).setDepth(depth);
  mesh.setVisible(false);
  return {
    paint(patches, { type, column, alpha }) {
      const geometry = { vertices: [], indices: [] };
      const cell = {
        x: column * ELEMENT_BLOCK,
        y: ELEMENT_TYPES.indexOf(type) * ELEMENT_BLOCK,
      };
      patches.forEach((patch) => pushPatch(geometry, patch, cell));
      Object.assign(mesh, geometry);
      mesh.setAlpha(alpha).setVisible(alpha > 0);
    },
    hide: () => mesh.setVisible(false),
  };
}

export function hasSkin(scene, type) {
  return scene.renderer.type === Phaser.WEBGL && ELEMENT_TYPES.includes(type);
}

export function createSkinPool(scene, { size, depth }) {
  if (scene.renderer.type !== Phaser.WEBGL) return Array.from({ length: size }, () => NO_MESH);
  return Array.from({ length: size }, () => createSkin(scene, depth));
}

export function bodyColumn(elapsedMs, frameMs) {
  return ELEMENT_CELLS.body + (Math.floor(elapsedMs / frameMs) % ELEMENT_BODY_FRAMES);
}
