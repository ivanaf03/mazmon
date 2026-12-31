import Phaser from 'phaser';
import { landscapeAspect } from '../../platform/screenShape.js';
import { COLORS, READABILITY, SIDE_PANEL_WIDTH } from './theme.js';

const STANDARD_SCREEN = { width: 640, height: 360 };
const WIDEST_SCREEN = 756;

function screenWidth() {
  const aspect = landscapeAspect();
  if (aspect === null) return STANDARD_SCREEN.width;
  const fitting = Phaser.Math.Snap.Floor(STANDARD_SCREEN.height * aspect, 2);
  return Phaser.Math.Clamp(fitting, STANDARD_SCREEN.width, WIDEST_SCREEN);
}

export const SCREEN = Object.freeze({ width: screenWidth(), height: STANDARD_SCREEN.height });
export const VIEW = Object.freeze({ width: 480, height: 270 });

const TOP_LEFT = 0;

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

function zoomOf(scene) {
  const design = layoutOf(scene);
  const { width, height } = scene.scale.gameSize;
  return Math.min(width / design.width, height / design.height);
}

export function coverOf(scene) {
  const design = layoutOf(scene);
  const zoom = zoomOf(scene);
  const width = scene.scale.width / zoom;
  const height = scene.scale.height / zoom;
  return { x: (design.width - width) / 2, y: (design.height - height) / 2, width, height };
}

function sharpenTexts(gameObjects, zoom) {
  gameObjects.forEach((gameObject) => {
    if (gameObject instanceof Phaser.GameObjects.Text) gameObject.setResolution(zoom);
    if (gameObject instanceof Phaser.GameObjects.Container) sharpenTexts(gameObject.list, zoom);
  });
}

function zoomCameras(scene) {
  const zoom = zoomOf(scene);
  const cover = coverOf(scene);
  scene.cameras.cameras.forEach((camera) =>
    camera.setOrigin(TOP_LEFT).setZoom(zoom).setScroll(cover.x, cover.y),
  );
}

function applyZoom(scene) {
  zoomCameras(scene);
  sharpenTexts(scene.children.list, zoomOf(scene));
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
  if (text.style.color === COLORS.ink) return;
  if (READABILITY.softColors.includes(text.style.color)) text.setColor(COLORS.text);
  text.setStroke(COLORS.outline, READABILITY.contrastStroke);
}

function watchScene(scene) {
  const events = scene.sys.events;
  events.on(Phaser.Scenes.Events.READY, () => zoomCameras(scene));
  events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (gameObject) => {
    if (!(gameObject instanceof Phaser.GameObjects.Text)) return;
    gameObject.setResolution(zoomOf(scene));
    makeReadable(gameObject, scene.registry.get(SETTINGS_KEY));
  });
}

export function installViewport(game) {
  game.scene.scenes.forEach((scene) => {
    watchScene(scene);
    if (isStarted(scene)) applyZoom(scene);
  });
  game.scale.on(Phaser.Scale.Events.RESIZE, () =>
    game.scene.getScenes(false).filter(isStarted).forEach(applyZoom),
  );
}
