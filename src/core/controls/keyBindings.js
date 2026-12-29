export const MOVE_ACTIONS = Object.freeze(['up', 'left', 'down', 'right']);
export const SLOT_ACTIONS = Object.freeze(['slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6']);
export const TOOL_ACTIONS = Object.freeze(['interact', 'map', 'bag', 'stats']);
export const ACTIONS = Object.freeze([...MOVE_ACTIONS, ...TOOL_ACTIONS, ...SLOT_ACTIONS]);

export const DEFAULT_KEYS = Object.freeze({
  up: 'W',
  left: 'A',
  down: 'S',
  right: 'D',
  interact: 'E',
  map: 'M',
  bag: 'TAB',
  stats: 'Q',
  slot1: 'ONE',
  slot2: 'TWO',
  slot3: 'THREE',
  slot4: 'FOUR',
  slot5: 'FIVE',
  slot6: 'SIX',
});

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const DIGITS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
const NUMPAD_PREFIX = 'NUMPAD_';
const OTHER_KEYS = [
  'UP',
  'LEFT',
  'DOWN',
  'RIGHT',
  'SPACE',
  'ENTER',
  'TAB',
  'SHIFT',
  'COMMA',
  'PERIOD',
  'MINUS',
  'PLUS',
];

export const BINDABLE_KEYS = Object.freeze([
  ...LETTERS,
  ...DIGITS,
  ...DIGITS.map((digit) => `${NUMPAD_PREFIX}${digit}`),
  ...OTHER_KEYS,
]);

export function ownerOf(keys, key) {
  return ACTIONS.find((action) => keys[action] === key) ?? null;
}

export function rebind(keys, action, key) {
  if (!BINDABLE_KEYS.includes(key)) return { keys, isAllowed: false, swapped: null };
  const owner = ownerOf(keys, key);
  const swapped = owner === action ? null : owner;
  const displaced = swapped === null ? {} : { [swapped]: keys[action] };
  return { keys: { ...keys, ...displaced, [action]: key }, isAllowed: true, swapped };
}

export function hasUniqueKeys(keys) {
  return new Set(Object.values(keys)).size === ACTIONS.length;
}

export function keysOfAction(keys, action) {
  const key = keys[action];
  const twin = `${NUMPAD_PREFIX}${key}`;
  const hasFreeTwin = DIGITS.includes(key) && ownerOf(keys, twin) === null;
  return hasFreeTwin ? [key, twin] : [key];
}
