import {
  ACTIONS,
  MOVE_ACTIONS,
  SLOT_ACTIONS,
  TOOL_ACTIONS,
} from '../../core/controls/keyBindings.js';
import { currentKeys, nextListKeys } from '../../platform/keyBindings.js';
import { isTouching } from '../../platform/touchMode.js';
import { fillTemplate } from './format.js';

const KEY_PLACEHOLDER = /\{key[A-Z]\w*\}/;
const KEY_MENTION = / \((\{key[A-Z]\w*\}|[A-Z][a-z]*)\)/;

const placeholderOf = (action) => `key${action[0].toUpperCase()}${action.slice(1)}`;

export function keyLabel(names, key) {
  return names[key] ?? key;
}

function touchValues({ touchNames, listSeparator }) {
  const slots = SLOT_ACTIONS.map((action, index) => [placeholderOf(action), String(index + 1)]);
  return {
    ...Object.fromEntries(
      TOOL_ACTIONS.map((action) => [placeholderOf(action), touchNames[action]]),
    ),
    ...Object.fromEntries(slots),
    keySlots: slots.map(([, label]) => label).join(listSeparator),
  };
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

function withoutKeyMentions(template, { keyMentions }) {
  return template.replace(KEY_MENTION, (mention, key) =>
    key.startsWith('{') || keyMentions.includes(key) ? '' : mention,
  );
}

export function fillKeys(template, text) {
  if (!isTouching()) return fillTemplate(template, keyValues(text));
  return fillTemplate(withoutKeyMentions(template, text), touchValues(text));
}

function isPerDevice(node) {
  return typeof node?.desktop === 'string' && typeof node.touch === 'string';
}

function liveValue(value, text) {
  if (isPerDevice(value)) return () => fillKeys(isTouching() ? value.touch : value.desktop, text);
  const mentionsKeys =
    typeof value === 'string' && (KEY_PLACEHOLDER.test(value) || KEY_MENTION.test(value));
  return mentionsKeys ? () => fillKeys(value, text) : null;
}

function liveCopy(node, text) {
  if (typeof node !== 'object' || node === null) return node;
  const copy = Array.isArray(node) ? [] : {};
  Object.entries(node).forEach(([name, value]) => {
    const get = liveValue(value, text);
    if (get) Object.defineProperty(copy, name, { enumerable: true, get });
    else copy[name] = liveCopy(value, text);
  });
  return copy;
}

export function createLiveText(text) {
  return liveCopy(text, text);
}
