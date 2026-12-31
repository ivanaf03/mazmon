import Phaser from 'phaser';
import { listenNavigation } from '../../../platform/input.js';
import { playMove } from '../../audio/interfaceSound.js';
import { SPACING } from '../theme.js';
import { createButton } from './button.js';
import { createTooltip } from './tooltip.js';

const PREVIOUS = -1;
const NEXT = 1;

export function createList(scene, config) {
  const { x, y, spacing, options, depth = 0, initialFocus = 0, width, variant } = config;
  let focused = -1;
  let enabled = true;
  const hasHints = options.some((option) => option.hint);
  const tooltip = config.hintBox ?? (hasHints ? createTooltip(scene) : null);

  const whenEnabled =
    (action) =>
    (...args) => {
      if (enabled) action(...args);
    };

  const buttons = options.map((option, index) =>
    createButton(scene, {
      x,
      y: y + index * spacing,
      width,
      maxHeight: spacing - SPACING.tiny,
      variant,
      depth,
      origin: config.origin,
      label: option.label,
      icon: option.icon,
      primary: option.primary,
      onPress: whenEnabled(() => choose(index)),
      onHover: whenEnabled(() => moveTo(index)),
    }),
  );
  options.forEach((option, index) => buttons[index].setDisabled(Boolean(option.disabled)));

  function focus(index) {
    if (buttons[index].isDisabled()) return;
    focused = index;
    buttons.forEach((button, buttonIndex) => button.setFocused(buttonIndex === focused));
    tooltip?.show(options[focused].hint, buttons[focused].bounds());
  }

  function moveTo(index) {
    if (index !== focused && !buttons[index].isDisabled()) playMove(scene);
    focus(index);
  }

  function step(direction) {
    const total = buttons.length;
    for (let offset = 1; offset <= total; offset += 1) {
      const candidate = Phaser.Math.Wrap(focused + direction * offset, 0, total);
      if (!buttons[candidate].isDisabled()) return moveTo(candidate);
    }
  }

  function choose(index) {
    options[index].onPress?.();
  }

  const change = (direction) => options[focused]?.onChange?.(direction);

  const stopNavigation = listenNavigation(scene.input.keyboard, {
    up: whenEnabled(() => step(PREVIOUS)),
    down: whenEnabled(() => step(NEXT)),
    left: whenEnabled(() => change(PREVIOUS)),
    right: whenEnabled(() => change(NEXT)),
    confirm: whenEnabled(() => {
      if (options[focused]?.onPress) buttons[focused].press();
    }),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);
  focus(Math.min(initialFocus, buttons.length - 1));
  if (buttons[focused]?.isDisabled() ?? true) step(NEXT);

  return {
    setEnabled(value) {
      enabled = value;
      if (!enabled) tooltip?.hide();
    },
    setLabel: (index, label) => buttons[index].setLabel(label),
    focus,
    destroy() {
      stopNavigation();
      tooltip?.hide();
      buttons.forEach((button) => button.destroy());
    },
  };
}
