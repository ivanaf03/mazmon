import Phaser from 'phaser';
import { COLORS, READABILITY, SIDE_PANEL_WIDTH } from './theme.js';

export const SCREEN = Object.freeze({ width: 640, height: 360 });
export const VIEW = Object.freeze({ width: 480, height: 270 });

const FRAME_OFFSET = Object.freeze({
  x: (SCREEN.width - VIEW.width) / 2,
  y: (SCREEN.height - VIEW.height) / 2,
});
const MINIMUM_ZOOM = 1;
const TOP_LEFT = 0;

export function zoomFor(width, height) {
  const fit = Math.floor(Math.min(width / SCREEN.width, height / SCREEN.height));
  return Math.max(MINIMUM_ZOOM, fit);
}

export function canvasSizeFor(zoom) {
  return { width: SCREEN.width * zoom, height: SCREEN.height * zoom };
}

export function usesFullScreen(scene) {
  return scene.fullScreen === true;
}

export function layoutOf(scene) {
  return { x: 0, y: 0, ...(usesFullScreen(scene) ? SCREEN : VIEW) };
}

export function playAreaOf(scene) {
  if (!usesFullScreen(scene)) return layoutOf(scene);
  return {
    x: SIDE_PANEL_WIDTH,
    y: 0,
    width: SCREEN.width - SIDE_PANEL_WIDTH,
    height: SCREEN.height,
  };
}

export function centerOfArea(area) {
  return { x: area.x + area.width / 2, y: area.y + area.height / 2 };
}

export function coverOf(scene) {
  if (usesFullScreen(scene)) return { x: 0, y: 0, ...SCREEN };
  return { x: -FRAME_OFFSET.x, y: -FRAME_OFFSET.y, ...SCREEN };
}

function sharpenTexts(gameObjects, zoom) {
  gameObjects.forEach((gameObject) => {
    if (gameObject instanceof Phaser.GameObjects.Text) gameObject.setResolution(zoom);
    if (gameObject instanceof Phaser.GameObjects.Container) sharpenTexts(gameObject.list, zoom);
  });
}

function zoomCameras(scene, zoom) {
  const cover = coverOf(scene);
  scene.cameras.cameras.forEach((camera) =>
    camera.setOrigin(TOP_LEFT).setZoom(zoom).setScroll(cover.x, cover.y),
  );
}

function applyZoom(scene, zoom) {
  zoomCameras(scene, zoom);
  sharpenTexts(scene.children.list, zoom);
}

function isStarted(scene) {
  const { status } = scene.sys.settings;
  return status >= Phaser.Scenes.START && status <= Phaser.Scenes.SLEEPING;
}

const SETTINGS_KEY = 'settings';

function makeReadable(text, settings) {
  if (!settings) return;
  if (settings.largerText) {
    const size = Number.parseFloat(text.style.fontSize);
    text.setFontSize(`${Math.round(size * READABILITY.largeTextScale)}px`);
  }
  if (!settings.highContrast) return;
  if (READABILITY.softColors.includes(text.style.color)) text.setColor(COLORS.text);
  text.setStroke(COLORS.outline, READABILITY.contrastStroke);
}

function watchScene(scene, currentZoom) {
  const events = scene.sys.events;
  events.on(Phaser.Scenes.Events.READY, () => zoomCameras(scene, currentZoom()));
  events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (gameObject) => {
    if (!(gameObject instanceof Phaser.GameObjects.Text)) return;
    gameObject.setResolution(currentZoom());
    makeReadable(gameObject, scene.registry.get(SETTINGS_KEY));
  });
}

export function installViewport(game) {
  let zoom = game.scale.width / SCREEN.width;
  const currentZoom = () => zoom;
  game.scene.scenes.forEach((scene) => {
    watchScene(scene, currentZoom);
    if (isStarted(scene)) applyZoom(scene, zoom);
  });

  game.scale.on(Phaser.Scale.Events.RESIZE, () => {
    const { width, height } = game.scale.parentSize;
    const next = zoomFor(width, height);
    if (next === zoom) return;
    zoom = next;
    const size = canvasSizeFor(zoom);
    game.scale.resize(size.width, size.height);
    game.scene
      .getScenes(false)
      .filter(isStarted)
      .forEach((scene) => applyZoom(scene, zoom));
  });
}
