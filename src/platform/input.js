import Phaser from 'phaser';

const NAVIGATION_KEYS = {
  up: ['UP', 'W'],
  down: ['DOWN', 'S'],
  left: ['LEFT', 'A'],
  right: ['RIGHT', 'D'],
  confirm: ['ENTER', 'SPACE'],
  back: ['ESC'],
  restart: ['R'],
  nextTab: ['TAB'],
  interact: ['E'],
  help: ['H'],
  bag: ['TAB'],
  map: ['M'],
  account: ['C'],
  pageUp: ['PAGE_UP'],
  pageDown: ['PAGE_DOWN'],
};

const SINGLE_PRESS_INTENTS = new Set([
  'confirm',
  'back',
  'restart',
  'nextTab',
  'interact',
  'help',
  'bag',
  'map',
  'account',
]);

const SLOT_KEYS = [
  ['ONE', 'NUMPAD_ONE'],
  ['TWO', 'NUMPAD_TWO'],
  ['THREE', 'NUMPAD_THREE'],
  ['FOUR', 'NUMPAD_FOUR'],
  ['FIVE', 'NUMPAD_FIVE'],
  ['SIX', 'NUMPAD_SIX'],
];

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
  return { isHeld: (key) => heldCodes.has(key.keyCode) };
}

export function createInput(input, { isHeld }) {
  const { W, A, S, D } = input.keyboard.addKeys('W,A,S,D');
  const pointer = input.mousePointer;
  const intents = {
    move: { x: 0, y: 0 },
    aim: { x: 0, y: 0 },
    primary: false,
    secondary: false,
  };

  function read(camera) {
    setNormalized(
      intents.move,
      Number(isHeld(D)) - Number(isHeld(A)),
      Number(isHeld(S)) - Number(isHeld(W)),
    );
    pointer.positionToCamera(camera, intents.aim);
    intents.primary = pointer.leftButtonDown();
    intents.secondary = pointer.rightButtonDown();
    return intents;
  }

  return { read };
}

function bindKeys(keyboard, bindings) {
  bindings.forEach(([event, handler]) => keyboard.on(event, handler));
  return () => bindings.forEach(([event, handler]) => keyboard.off(event, handler));
}

function ignoringRepeats(intent, handler) {
  if (!SINGLE_PRESS_INTENTS.has(intent)) return handler;
  return (event) => {
    if (!event?.repeat) handler(event);
  };
}

export function listenNavigation(keyboard, handlers) {
  const bindings = Object.entries(handlers).flatMap(([intent, handler]) => {
    const listener = ignoringRepeats(intent, handler);
    return NAVIGATION_KEYS[intent].map((key) => [
      Phaser.Input.Keyboard.Events.KEY_DOWN + key,
      listener,
    ]);
  });
  return bindKeys(keyboard, bindings);
}

export function listenSlotKeys(keyboard, onSlot) {
  const bindings = SLOT_KEYS.flatMap((keys, slotIndex) =>
    keys.map((key) => [Phaser.Input.Keyboard.Events.KEY_DOWN + key, () => onSlot(slotIndex)]),
  );
  return bindKeys(keyboard, bindings);
}
