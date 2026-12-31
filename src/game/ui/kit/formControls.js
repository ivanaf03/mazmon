import { playMove } from '../../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { SPACING, TEXT_STYLES } from '../theme.js';
import { BUTTON_VARIANTS, createButton } from './button.js';
import { createSelect } from './select.js';
import { createSlider } from './slider.js';
import { createToggle } from './toggle.js';

export const CONTROLS = Object.freeze({
  select: 'select',
  range: 'range',
  toggle: 'toggle',
  flags: 'flags',
  button: 'button',
});

const RANGE = { width: 130 };
const FLAG_SPACING = 20;
const MIDDLE_LEFT = [0, 0.5];

function createSelectControl(scene, { definition, area, onHover }) {
  const { describe, open, change } = definition;
  const select = createSelect(scene, { ...area, onPress: open, onHover });
  return {
    change,
    press: select.press,
    refresh: () => select.setLabel(describe()),
  };
}

function createRangeControl(scene, { definition, area, onHover }) {
  const { minimum, maximum, get, set, describe, onSettle } = definition;
  const middle = area.y + area.height / 2;
  const slider = createSlider(scene, {
    x: area.x + SPACING.small,
    y: middle,
    width: RANGE.width,
    hitHeight: area.height,
    minimum,
    maximum,
    value: get(),
    onChange: set,
    onRelease: onSettle,
    onHover,
  });
  const label = scene.add
    .text(area.x + RANGE.width + SPACING.wide, middle, '', TEXT_STYLES.body)
    .setOrigin(...MIDDLE_LEFT);
  return {
    change(step) {
      playMove(scene);
      slider.changeBy(step * (definition.step ?? 1));
      onSettle?.();
    },
    refresh: () => label.setText(describe()),
  };
}

function createToggleControl(scene, { definition, area, onHover }) {
  const toggle = createToggle(scene, {
    x: area.x,
    y: area.y + area.height / 2,
    height: area.height,
    labels: definition.labels,
    isOn: definition.isOn,
    onToggle: definition.toggle,
    onHover,
  });
  return { change: toggle.press, press: toggle.press, refresh: toggle.refresh };
}

function createFlagsControl(scene, { definition, area, onHover }) {
  const { flags, isOn, toggle, change } = definition;
  const buttons = flags.map((label, index) =>
    createButton(scene, {
      x: area.x + SPACING.tiny + index * FLAG_SPACING,
      y: area.y + area.height / 2,
      origin: MIDDLE_LEFT,
      variant: BUTTON_VARIANTS.plain,
      sound: SOUND_EVENTS.toggle,
      maxHeight: area.height,
      label,
      onPress: () => toggle(index),
      onHover,
    }),
  );
  return {
    change,
    refresh: () => buttons.forEach((button, index) => button.setSelected(isOn(index))),
  };
}

function createButtonControl(scene, { definition, area, onHover }) {
  const { describe, open, isActive } = definition;
  const button = createButton(scene, {
    x: area.x,
    y: area.y + area.height / 2,
    width: area.width,
    maxHeight: area.height,
    origin: MIDDLE_LEFT,
    label: describe(),
    onPress: open,
    onHover,
  });
  return {
    press: button.press,
    refresh() {
      button.setLabel(describe());
      button.setSelected(isActive());
    },
  };
}

const BUILDERS = {
  [CONTROLS.select]: createSelectControl,
  [CONTROLS.range]: createRangeControl,
  [CONTROLS.toggle]: createToggleControl,
  [CONTROLS.flags]: createFlagsControl,
  [CONTROLS.button]: createButtonControl,
};

export function createControl(scene, config) {
  return BUILDERS[config.definition.control](scene, config);
}
