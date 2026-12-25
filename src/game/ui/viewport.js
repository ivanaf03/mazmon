import Phaser from 'phaser';

export const VIEW = Object.freeze({ width: 480, height: 270 });

const MINIMUM_ZOOM = 1;
const TOP_LEFT = 0;

export function zoomFor(width, height) {
  const fit = Math.floor(Math.min(width / VIEW.width, height / VIEW.height));
  return Math.max(MINIMUM_ZOOM, fit);
}

export function canvasSizeFor(zoom) {
  return { width: VIEW.width * zoom, height: VIEW.height * zoom };
}

function sharpenTexts(gameObjects, zoom) {
  gameObjects.forEach((gameObject) => {
    if (gameObject instanceof Phaser.GameObjects.Text) gameObject.setResolution(zoom);
    if (gameObject instanceof Phaser.GameObjects.Container) sharpenTexts(gameObject.list, zoom);
  });
}

function zoomCameras(scene, zoom) {
  scene.cameras.cameras.forEach((camera) => camera.setOrigin(TOP_LEFT).setZoom(zoom));
}

function applyZoom(scene, zoom) {
  zoomCameras(scene, zoom);
  sharpenTexts(scene.children.list, zoom);
}

function isStarted(scene) {
  const { status } = scene.sys.settings;
  return status >= Phaser.Scenes.START && status <= Phaser.Scenes.SLEEPING;
}

function watchScene(scene, currentZoom) {
  const events = scene.sys.events;
  events.on(Phaser.Scenes.Events.READY, () => zoomCameras(scene, currentZoom()));
  events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (gameObject) => {
    if (gameObject instanceof Phaser.GameObjects.Text) gameObject.setResolution(currentZoom());
  });
}

export function installViewport(game) {
  let zoom = game.scale.width / VIEW.width;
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
