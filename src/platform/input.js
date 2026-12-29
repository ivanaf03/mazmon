import Phaser from 'phaser';
import { SLOT_ACTIONS } from '../core/controls/keyBindings.js';
import { currentKeys, gameKeysOf, menuKeysOf, watchKeys } from './keyBindings.js';

const { KeyCodes } = Phaser.Input.Keyboard;
const KEY_NAMES = new Map(Object.entries(KeyCodes).map(([name, code]) => [code, name]));

const REPEATING_INTENTS = new Set(['up', 'down', 'left', 'right', 'pageUp', 'pageDown']);

export function keyNameOf(event) {
  return KEY_NAMES.get(event.keyCode) ?? null;
}

function setNormalized(target, x, y) {
  const length = Math.hypot(x, y);
  target.x = length > 0 ? x / length : 0;
  target.y = length > 0 ? y / length : 0;
}

export function createHeldKeys(target) {
  const heldCodes = new Set();
  target.addEventListener('keydown', (event) => heldCodes.add(event.keyCode));
  target.addEventListener('keyup', (event) => heldCodes.delete(event.keyCode));
  target.addEventListener('blur', () => heldCodes.clear());
  return { isHeld: (keyName) => heldCodes.has(KeyCodes[keyName]) };
}

export function createInput(input, { isHeld, isPointerTaken }) {
  const pointer = input.mousePointer;
  const intents = {
    move: { x: 0, y: 0 },
    aim: { x: 0, y: 0 },
    primary: false,
    secondary: false,
  };

  function read(camera) {
    const { up, down, left, right } = currentKeys();
    const canAttack = !isPointerTaken();
    setNormalized(
      intents.move,
      Number(isHeld(right)) - Number(isHeld(left)),
      Number(isHeld(down)) - Number(isHeld(up)),
    );
    pointer.positionToCamera(camera, intents.aim);
    intents.primary = canAttack && pointer.leftButtonDown();
    intents.secondary = canAttack && pointer.rightButtonDown();
    return intents;
  }

  return { read };
}

function ignoringRepeats(intent, handler) {
  if (REPEATING_INTENTS.has(intent)) return handler;
  return (event) => {
    if (!event?.repeat) handler(event);
  };
}

function handlersByKey(handlers, keysOf) {
  const byKey = new Map();
  Object.entries(handlers).forEach(([intent, handler]) => {
    const listener = ignoringRepeats(intent, handler);
    keysOf(intent)
      .filter((key) => !byKey.has(key))
      .forEach((key) => byKey.set(key, listener));
  });
  return byKey;
}

function listenKeys(keyboard, handlers, keysOf) {
  let bound = new Map();

  function unbind() {
    bound.forEach((listener, key) =>
      keyboard.off(Phaser.Input.Keyboard.Events.KEY_DOWN + key, listener),
    );
  }

  function bind() {
    unbind();
    bound = handlersByKey(handlers, keysOf);
    bound.forEach((listener, key) =>
      keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + key, listener),
    );
  }

  bind();
  const stopWatching = watchKeys(bind);
  return () => {
    stopWatching();
    unbind();
  };
}

export const listenNavigation = (keyboard, handlers) => listenKeys(keyboard, handlers, menuKeysOf);

export const listenGameKeys = (keyboard, handlers) => listenKeys(keyboard, handlers, gameKeysOf);

export function slotHandlers(onSlot) {
  return Object.fromEntries(SLOT_ACTIONS.map((action, index) => [action, () => onSlot(index)]));
}
