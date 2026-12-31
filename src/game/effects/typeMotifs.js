import Phaser from 'phaser';
import { pointAt } from '../../core/combat/geometry.js';
import { MOTIF_TEXTURE, motifBurst, motifLoop } from '../assets/attackArt.js';
import { MOTIF_BASE_Y, MOTIF_CELL } from '../attacks/art/motifGeometry.js';
import { createEruptions } from './eruptions.js';
import { isInGap, spotsIn } from './areaSpots.js';

const FULL_TURN = Math.PI * 2;
const HALF = 2;
const CENTERED = 0.5;
const BASE_ORIGIN = MOTIF_BASE_Y / MOTIF_CELL.height;
const BASE_DROP = 6;

function release(sprite) {
  sprite.stop();
  sprite.setActive(false).setVisible(false);
}

function createMotif(scene) {
  const sprite = scene.add
    .sprite(0, 0, MOTIF_TEXTURE)
    .setOrigin(CENTERED, BASE_ORIGIN)
    .setActive(false)
    .setVisible(false);
  return sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => release(sprite));
}

function place(sprite, { x, y }) {
  const base = Math.round(y + BASE_DROP);
  sprite.setPosition(Math.round(x), base).setDepth(base);
}

export function createTypeMotifs(scene, { config, isReduced }) {
  const eruptions = createEruptions(scene, config.eruptions);
  const sprites = Array.from({ length: config.pool }, () => createMotif(scene));

  function plant(point, animation) {
    const sprite = sprites.find((candidate) => !candidate.active);
    if (!sprite) return null;
    place(sprite.setActive(true).setVisible(true), point);
    return sprite.play(animation);
  }

  function sow(area, animation) {
    const perArea = isReduced() ? Math.ceil(config.perArea / HALF) : config.perArea;
    return spotsIn(area, { ...config, perArea })
      .map((point) => plant(point, animation))
      .filter(Boolean);
  }

  function strideAt(radius) {
    const wanted = (config.perRing * config.spacing) / (FULL_TURN * Math.max(radius, 1));
    return HALF ** Math.max(0, Math.ceil(Math.log2(wanted)));
  }

  function burst(type, area) {
    sow(area, motifBurst(type));
  }

  function hold(type, area) {
    const held = sow(area, motifLoop(type));
    return { release: () => held.forEach(release) };
  }

  function strike(type, area) {
    (eruptions.covers(area) ? eruptions : { burst }).burst(type, area);
  }

  function linger(type, area) {
    return (eruptions.covers(area) ? eruptions : { hold }).hold(type, area);
  }

  function strikeLightly(type, area) {
    const isWide = area.radius >= config.eruptions.attackRadius;
    (isWide ? strike : burst)(type, area);
  }

  function ride(type, ring) {
    const riders = Array.from({ length: config.perRing }, (unused, index) => ({
      index,
      angle: (FULL_TURN * index) / config.perRing,
    }))
      .filter(({ angle }) => !isInGap(ring, angle))
      .map((rider) => ({ ...rider, sprite: plant(ring.center, motifLoop(type)) }))
      .filter(({ sprite }) => sprite);
    return {
      moveTo(radius) {
        const stride = strideAt(radius);
        for (const { index, angle, sprite } of riders) {
          place(sprite, pointAt(ring.center, angle, radius));
          sprite.setVisible(index % stride === 0);
        }
      },
      release: () => riders.forEach(({ sprite }) => release(sprite)),
    };
  }

  return {
    strike,
    linger,
    ride,
    light: { strike: strikeLightly, linger: hold, ride },
  };
}
