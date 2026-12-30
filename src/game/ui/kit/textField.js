import Phaser from 'phaser';
import { openSoftKeyboard } from '../../../platform/softKeyboard.js';
import { isTouching } from '../../../platform/touchMode.js';
import { fillTemplate } from '../format.js';
import { COLORS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';

const CARET = '_';
const SPACE = ' ';
const BORDER_WIDTH = 1;
const MIDDLE_LEFT = [0, 0.5];
const ANY_CHARACTER = () => true;

function isPrintable(event) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

export function createTextField(scene, config) {
  const { x, y, width, height, template, maxLength, onChange, onTyping } = config;
  const accepts = config.accepts ?? ANY_CHARACTER;
  const box = scene.add
    .rectangle(x, y, width, height, FILLS.field)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true });
  const label = scene.add
    .text(x + SPACING.small, y + height / 2 - SPACING.hairline, '', TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  let value = config.value ?? '';
  let typing = config.startTyping && !isTouching();
  let softKeyboard = null;
  let focused = false;

  function render() {
    const isLit = typing || focused;
    label.setText(fillTemplate(template, { value: typing ? `${value}${CARET}` : value }));
    label.setColor(isLit || value !== '' ? COLORS.highlight : COLORS.text);
    box.setFillStyle(isLit ? FILLS.raised : FILLS.field);
    box.setStrokeStyle(BORDER_WIDTH, isLit ? FILLS.focus : FILLS.border);
  }

  function setTyping(active) {
    typing = active;
    if (!active) softKeyboard?.close();
    render();
  }

  function clean(raw) {
    return [...raw].filter(accepts).join('').trimStart().slice(0, maxLength);
  }

  function showSoftKeyboard() {
    if (!isTouching()) return;
    softKeyboard?.close();
    softKeyboard = openSoftKeyboard({
      value,
      clean,
      onInput: write,
      onClose() {
        softKeyboard = null;
        setTyping(false);
      },
    });
    setTyping(true);
  }

  function write(next) {
    value = next;
    render();
    onChange(value);
  }

  function onKey(event) {
    if (!typing) return;
    if (event.key === 'Backspace' && value !== '') write(value.slice(0, -1));
    const isLeadingSpace = value === '' && event.key === SPACE;
    if (!isPrintable(event) || isLeadingSpace || value.length >= maxLength) return;
    if (accepts(event.key)) write(value + event.key);
  }

  function onPointerDown(pointer, currentlyOver) {
    const isPressed = currentlyOver.includes(box);
    if (isPressed) onTyping?.();
    setTyping(isPressed);
  }

  scene.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, onKey);
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, showSoftKeyboard);
  render();

  return {
    isTyping: () => typing,
    press: () => setTyping(true),
    stopTyping: () => setTyping(false),
    setFocused(active) {
      focused = active;
      render();
    },
    clear() {
      value = '';
      setTyping(false);
    },
    stop() {
      softKeyboard?.close();
      scene.input.keyboard.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, onKey);
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
    },
  };
}
