import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createButton } from './button.js';

const PREVIOUS = -1;
const NEXT = 1;

export function createOptionList(scene, config) {
  const { x, y, spacing, options, depth = 0, initialFocus = 0 } = config;
  let focused = initialFocus;
  let enabled = true;

  const whenEnabled =
    (action) =>
    (...args) => {
      if (enabled) action(...args);
    };

  function focus(index) {
    focused = Phaser.Math.Wrap(index, 0, options.length);
    buttons.forEach((button, buttonIndex) => button.setHighlighted(buttonIndex === focused));
  }

  const choose = (index) => options[index].onPress?.();
  const change = (direction) => options[focused].onChange?.(direction);

  const buttons = options.map((option, index) =>
    createButton(scene, {
      x,
      y: y + index * spacing,
      label: option.label,
      onPress: whenEnabled(() => choose(index)),
      onOver: whenEnabled(() => focus(index)),
      onOut: () => focus(focused),
    }),
  );
  buttons.forEach((button) => button.object.setDepth(depth));
  focus(focused);

  const stopNavigation = listenNavigation(scene.input.keyboard, {
    up: whenEnabled(() => focus(focused + PREVIOUS)),
    down: whenEnabled(() => focus(focused + NEXT)),
    left: whenEnabled(() => change(PREVIOUS)),
    right: whenEnabled(() => change(NEXT)),
    confirm: whenEnabled(() => choose(focused)),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopNavigation);

  return {
    setEnabled(value) {
      enabled = value;
    },
    setLabel: (index, label) => buttons[index].setLabel(label),
    destroy() {
      stopNavigation();
      buttons.forEach((button) => button.object.destroy());
    },
  };
}
