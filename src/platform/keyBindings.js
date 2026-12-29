import {
  ACTIONS,
  DEFAULT_KEYS,
  MOVE_ACTIONS,
  keysOfAction,
  ownerOf,
} from '../core/controls/keyBindings.js';

const ARROWS = { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT' };
const NEXT_LIST_KEY = 'PAGE_DOWN';
const MENU_KEYS = {
  confirm: ['ENTER', 'SPACE'],
  back: ['ESC'],
  restart: ['R'],
  nextTab: ['TAB'],
  help: ['H'],
  account: ['C'],
  remove: ['BACKSPACE', 'DELETE'],
  pageUp: ['PAGE_UP'],
  pageDown: [NEXT_LIST_KEY],
};
const NEVER_MOVES_IN_MENUS = [...Object.values(ARROWS), ...Object.values(MENU_KEYS).flat()];
const NEVER_ACTS_IN_MENUS = [...Object.values(ARROWS), ...MENU_KEYS.confirm];

const watchers = new Set();
let keys = DEFAULT_KEYS;

export const currentKeys = () => keys;

export function applyKeys(nextKeys) {
  keys = nextKeys;
  [...watchers].forEach((watcher) => watcher());
}

export function watchKeys(watcher) {
  watchers.add(watcher);
  return () => watchers.delete(watcher);
}

function actionKeysInMenus(action) {
  return keysOfAction(keys, action).filter((key) => !NEVER_ACTS_IN_MENUS.includes(key));
}

export function nextListKeys() {
  return [...actionKeysInMenus('interact'), NEXT_LIST_KEY];
}

export function menuKeysOf(intent) {
  if (intent === 'nextList') return nextListKeys();
  if (MOVE_ACTIONS.includes(intent))
    return [
      ARROWS[intent],
      ...keysOfAction(keys, intent).filter((key) => !NEVER_MOVES_IN_MENUS.includes(key)),
    ];
  return ACTIONS.includes(intent) ? actionKeysInMenus(intent) : MENU_KEYS[intent];
}

export function gameKeysOf(intent) {
  if (ACTIONS.includes(intent)) return keysOfAction(keys, intent);
  return MENU_KEYS[intent].filter((key) => ownerOf(keys, key) === null);
}
