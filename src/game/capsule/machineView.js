import Phaser from 'phaser';
import { capsuleKey } from './capsuleAssets.js';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import {
  CAPSULE_TEXTURES,
  BALL_PIVOT,
  BALL_SIZE,
  DROPPING_BALL,
  MACHINE_PARTS as PARTS,
  PILED_BALLS,
  ballFrame,
} from './machineGeometry.js';
import { CAPSULE_MACHINE } from '../ui/theme.js';

const LIGHT_LIFT = 8;
const TRAY_KIND = 'poke';
const SLOT_TOUCH_MARGIN = 6;
const BELOW_GLASS = ['glass-back'];
const ABOVE_TRAY = ['glass-front', 'roof'];

const layer = (scene, name) => scene.add.image(0, 0, capsuleKey(name)).setOrigin(0);

function ballSprite(scene, { x, y, kind }) {
  return scene.add
    .sprite(x, y, capsuleKey(CAPSULE_TEXTURES.balls), ballFrame(kind, 'closed'))
    .setOrigin(BALL_PIVOT.x, BALL_PIVOT.y);
}

function maskToGlass(scene, group) {
  if (scene.renderer.type !== Phaser.WEBGL) return null;
  const { x, y } = CAPSULE_LAYOUT.machine;
  const shape = scene.make.image({ x, y, key: capsuleKey('glass-back'), add: false }).setOrigin(0);
  group.enableFilters();
  group.filters.internal.addMask(shape);
  return shape;
}

function createBallGroup(scene) {
  const piled = PILED_BALLS.map((spot) => ballSprite(scene, spot));
  const falling = ballSprite(scene, PILED_BALLS[DROPPING_BALL]);
  const { x, y } = CAPSULE_LAYOUT.machine;
  const group = scene.add.container(x, y, [...piled, falling.setVisible(false)]);
  return { group, piled, falling, maskShape: maskToGlass(scene, group) };
}

export function trayBallPoint() {
  const { trayRest } = PARTS;
  return { x: trayRest.x, y: trayRest.y - (BALL_SIZE.height - BALL_SIZE.centerY) + 1 };
}

function createEyes(scene) {
  return PARTS.eyes.map((center) => ({
    center,
    eye: scene.add.image(center.x, center.y, capsuleKey('eye')),
    pupil: scene.add.image(center.x, center.y, capsuleKey('pupil')),
  }));
}

function createGears(scene) {
  const names = ['gear-large', 'gear-small'];
  return PARTS.gears.map((gear, index) =>
    scene.add.image(gear.x, gear.y, capsuleKey(names[index])),
  );
}

function createTrayParts(scene) {
  const { trayRest } = PARTS;
  const ball = ballSprite(scene, { ...trayBallPoint(), kind: TRAY_KIND }).setVisible(false);
  const light = scene.add
    .image(trayRest.x, trayRest.y - LIGHT_LIFT, capsuleKey(CAPSULE_TEXTURES.light))
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  return { ball, light };
}

function createSlotParts(scene) {
  const { slit, slot } = PARTS;
  const center = { x: slit.x + slit.width / 2, y: slit.y + slit.height / 2 };
  const glow = scene.add
    .image(center.x, center.y, capsuleKey('slot-glow'))
    .setTint(CAPSULE_MACHINE.slotGlow)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  const zone = scene.add
    .zone(center.x, center.y, slot.width + SLOT_TOUCH_MARGIN, slot.height + SLOT_TOUCH_MARGIN)
    .setInteractive({ useHandCursor: true });
  return { center, glow, zone };
}

function createCrankParts(scene) {
  const { x, y, reach } = PARTS.crank;
  const arm = scene.add.image(x, y, capsuleKey('crank-arm'));
  const knob = scene.add.image(x, y, capsuleKey('crank-knob'));
  const cue = scene.add.image(x, y, capsuleKey('crank-cue')).setVisible(false);
  const ring = scene.add.graphics({ x, y });
  const zone = scene.add.zone(x, y, reach * 2, reach * 2).setInteractive({
    hitArea: new Phaser.Geom.Circle(reach, reach, reach),
    hitAreaCallback: Phaser.Geom.Circle.Contains,
    draggable: true,
    useHandCursor: true,
  });
  return { arm, knob, cue, ring, zone };
}

export function createMachineView(scene) {
  const { x, y } = CAPSULE_LAYOUT.machine;
  const back = scene.add.container(
    x,
    y,
    BELOW_GLASS.map((name) => layer(scene, name)),
  );
  const balls = createBallGroup(scene);
  const gears = createGears(scene);
  const eyes = createEyes(scene);
  const slot = createSlotParts(scene);
  const tray = createTrayParts(scene);
  const crank = createCrankParts(scene);
  const container = scene.add.container(x, y, [
    ...gears,
    layer(scene, 'body'),
    layer(scene, 'face'),
    ...eyes.flatMap(({ eye, pupil }) => [eye, pupil]),
    layer(scene, 'slot'),
    slot.glow,
    tray.ball,
    layer(scene, 'tray'),
    tray.light,
    ...ABOVE_TRAY.map((name) => layer(scene, name)),
    slot.zone,
    crank.ring,
    crank.cue,
    crank.arm,
    crank.knob,
    crank.zone,
  ]);
  return { back, container, balls, gears, eyes, slot, tray, crank };
}

export function machineParts(view) {
  return [view.back, view.balls.group, view.container];
}

export function toWorld(view, point) {
  return { x: view.container.x + point.x, y: view.container.y + point.y };
}
