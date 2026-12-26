import Phaser from 'phaser';
import { capsuleKey } from './capsuleAssets.js';
import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import {
  CAPSULE_TEXTURES,
  DROPPING_LANTERN,
  HANGING_LANTERNS,
  LANTERN_FRAMES,
  LANTERN_SIZE,
  MACHINE_PARTS as PARTS,
} from './machineGeometry.js';
import { CAPSULE_MACHINE } from '../ui/theme.js';

const CENTER = 0.5;
const HOOK_OFFSET = 2;
const LIGHT_LIFT = 8;
const SLOT_TOUCH_MARGIN = 6;
const BELOW_GLASS = ['glass-back'];
const ABOVE_TRAY = ['glass-front', 'roof'];

const layer = (scene, name) => scene.add.image(0, 0, capsuleKey(name)).setOrigin(0);

function hangPoint({ x, row }) {
  const y = PARTS.rack.y + row * PARTS.rack.rowGap + HOOK_OFFSET + LANTERN_SIZE.string;
  return { x: x + 1, y };
}

function lanternSprite(scene, { x, y }) {
  return scene.add
    .sprite(x, y, capsuleKey(CAPSULE_TEXTURES.lantern), LANTERN_FRAMES.off)
    .setOrigin(CENTER, 0);
}

function maskToGlass(scene, group) {
  if (scene.renderer.type !== Phaser.WEBGL) return null;
  const { x, y } = CAPSULE_LAYOUT.machine;
  const shape = scene.make.image({ x, y, key: capsuleKey('glass-back'), add: false }).setOrigin(0);
  group.enableFilters();
  group.filters.internal.addMask(shape);
  return shape;
}

function createLanternGroup(scene) {
  const hanging = HANGING_LANTERNS.map((spot) => lanternSprite(scene, hangPoint(spot)));
  const falling = lanternSprite(scene, hangPoint(HANGING_LANTERNS[DROPPING_LANTERN]));
  const { x, y } = CAPSULE_LAYOUT.machine;
  const group = scene.add.container(x, y, [...hanging, falling.setVisible(false)]);
  return { group, hanging, falling, maskShape: maskToGlass(scene, group) };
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
  const lantern = lanternSprite(scene, trayRest).setOrigin(CENTER, 1).setVisible(false);
  const light = scene.add
    .image(trayRest.x, trayRest.y - LIGHT_LIFT, capsuleKey(CAPSULE_TEXTURES.light))
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  return { lantern, light };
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
  const lanterns = createLanternGroup(scene);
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
    tray.lantern,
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
  return { back, container, lanterns, gears, eyes, slot, tray, crank };
}

export function machineParts(view) {
  return [view.back, view.lanterns.group, view.container];
}

export function toWorld(view, point) {
  return { x: view.container.x + point.x, y: view.container.y + point.y };
}
