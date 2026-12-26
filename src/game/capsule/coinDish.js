import Phaser from 'phaser';
import { capsuleKey } from './capsuleAssets.js';
import { COIN_DISH, LARGE_COIN } from './machineGeometry.js';
import { toWorld } from './machineView.js';
import { AMBIENT_LOOPS, DURATIONS } from '../ui/theme.js';

const FOREVER = -1;
const FLOAT_DISTANCE = 2;
const GRAB_SCALE = 1.2;
const CLICK_DISTANCE = 4;
const SLOT_REACH = 24;
const CUE = { x: 184, y: 184, slide: 3 };
const PILE = [
  { x: -8, y: -4 },
  { x: 0, y: -3 },
  { x: 8, y: -4 },
  { x: -4, y: -7 },
  { x: 4, y: -7 },
  { x: 0, y: -10 },
];

function createPile(scene) {
  return PILE.map(({ x, y }) =>
    scene.add.image(COIN_DISH.x + x, COIN_DISH.y + y, capsuleKey('coin')),
  );
}

function createCue(scene, reduced) {
  const cue = scene.add.image(CUE.x, CUE.y, capsuleKey('coin-cue')).setVisible(false);
  if (reduced) return cue;
  scene.tweens.add({
    targets: cue,
    x: CUE.x + CUE.slide,
    duration: AMBIENT_LOOPS.coinFloat / 2,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: FOREVER,
  });
  return cue;
}

function listenCoinDrag({ coin, slot, canInsert, lift, rest, onInsert }) {
  let origin = null;
  const distanceTo = (point) => Phaser.Math.Distance.Between(coin.x, coin.y, point.x, point.y);

  coin.on(Phaser.Input.Events.GAMEOBJECT_DRAG_START, () => {
    if (!canInsert()) return;
    lift();
    coin.setScale(GRAB_SCALE);
    origin = { x: coin.x, y: coin.y };
  });
  coin.on(Phaser.Input.Events.GAMEOBJECT_DRAG, (pointer, x, y) => {
    if (origin && canInsert()) coin.setPosition(x, y);
  });
  coin.on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, () => {
    if (!origin) return;
    const isClick = distanceTo(origin) < CLICK_DISTANCE;
    origin = null;
    if (!canInsert()) return;
    if (isClick || distanceTo(slot) < SLOT_REACH) onInsert();
    else rest({ glide: true });
  });
}

export function createCoinDish(scene, { view, reduced, canInsert, onInsert, onBlocked }) {
  const slot = toWorld(view, view.slot.center);
  scene.add.image(COIN_DISH.x, COIN_DISH.y, capsuleKey('coin-dish'));
  const pile = createPile(scene);
  const cue = createCue(scene, reduced);
  const coin = scene.add
    .image(LARGE_COIN.x, LARGE_COIN.y, capsuleKey('coin-large'))
    .setInteractive({ draggable: true, useHandCursor: true })
    .setVisible(false);

  function lift() {
    scene.tweens.killTweensOf(coin);
    coin.setAlpha(1);
  }

  function float() {
    if (reduced) return;
    scene.tweens.add({
      targets: coin,
      y: LARGE_COIN.y - FLOAT_DISTANCE,
      duration: AMBIENT_LOOPS.coinFloat,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: FOREVER,
    });
  }

  function rest({ glide }) {
    lift();
    coin.setScale(1).setVisible(true);
    if (!glide) coin.setPosition(LARGE_COIN.x, LARGE_COIN.y).setAlpha(0);
    scene.tweens.add({
      targets: coin,
      x: LARGE_COIN.x,
      y: LARGE_COIN.y,
      alpha: 1,
      duration: DURATIONS.medium,
      ease: 'Quad.easeOut',
      onComplete: float,
    });
  }

  function hide() {
    lift();
    coin.setVisible(false);
  }

  listenCoinDrag({ coin, slot, canInsert, lift, rest, onInsert });
  view.slot.zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
    canInsert() ? onInsert() : onBlocked(),
  );

  return {
    coin,
    lift,
    hide,
    show({ spare, offersCoin }) {
      pile.forEach((image, index) => image.setVisible(index < spare));
      cue.setVisible(offersCoin);
      if (offersCoin && !coin.visible) rest({ glide: false });
    },
    slotPoint: slot,
  };
}
