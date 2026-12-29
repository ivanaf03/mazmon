import { ACTIONS, MOVE_ACTIONS, SLOT_ACTIONS } from '../../core/controls/keyBindings.js';
import { currentKeys, nextListKeys } from '../../platform/keyBindings.js';
import { fillTemplate } from './format.js';

const KEY_PLACEHOLDER = /\{key[A-Z]\w*\}/;

const placeholderOf = (action) => `key${action[0].toUpperCase()}${action.slice(1)}`;

export function keyLabel(names, key) {
  return names[key] ?? key;
}

function keyValues({ keyNames, listSeparator }) {
  const keys = currentKeys();
  const labelOf = (action) => keyLabel(keyNames, keys[action]);
  const moves = MOVE_ACTIONS.map(labelOf);
  const areLetters = moves.every((label) => label.length === 1);
  return {
    ...Object.fromEntries(ACTIONS.map((action) => [placeholderOf(action), labelOf(action)])),
    keyMove: moves.join(areLetters ? '' : listSeparator),
    keySlots: SLOT_ACTIONS.map(labelOf).join(listSeparator),
    keyList: keyLabel(keyNames, nextListKeys()[0]),
  };
}

export function fillKeys(template, text) {
  return fillTemplate(template, keyValues(text));
}

function liveCopy(node, text) {
  if (typeof node !== 'object' || node === null) return node;
  const copy = Array.isArray(node) ? [] : {};
  Object.entries(node).forEach(([name, value]) => {
    if (typeof value === 'string' && KEY_PLACEHOLDER.test(value))
      Object.defineProperty(copy, name, { enumerable: true, get: () => fillKeys(value, text) });
    else copy[name] = liveCopy(value, text);
  });
  return copy;
}

export function createLiveText(text) {
  return liveCopy(text, text);
}
