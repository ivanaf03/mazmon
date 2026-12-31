import Phaser from 'phaser';
import { isTouchDevice } from '../../../platform/touchMode.js';
import { COLORS, DURATIONS, FILLS, SPACING, TEXT_STYLES } from '../theme.js';
import { KIT_TEXTURE } from '../../assets/kitArt.js';
import { SOUND_EVENTS } from '../../audio/soundEvents.js';
import { fontSizeOf, shrinkText } from '../fitText.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from '../pixelIcons.js';

const AUDIO_KEY = 'audio';

export const BUTTON_VARIANTS = Object.freeze({ framed: 'framed', plain: 'plain' });
export const BUTTON_SKINS = Object.freeze({ wood: 'wood' });

const CENTERED = [0.5, 0.5];
const PADDING = {
  framed: { x: SPACING.medium, y: SPACING.tiny },
  plain: { x: SPACING.tiny, y: 0 },
};
const MARKER = { width: 4, height: 6, gap: SPACING.small };
const PRESS_OFFSET = 1;
const BORDER_WIDTH = 1;
const LABEL_MARGIN = SPACING.small;
const INVISIBLE = 0;
const PLANK_EDGE = 5;
const UNDERLINE_HEIGHT = 1;
const TOUCH_MARGIN = { framed: 0, plain: SPACING.small };

const LOOKS = {
  primary: {
    plank: 'hover',
    fill: FILLS.pressed,
    border: FILLS.frame,
    color: COLORS.highlight,
    underline: false,
  },
  normal: {
    plank: 'normal',
    fill: FILLS.panel,
    border: FILLS.border,
    color: COLORS.text,
    underline: false,
  },
  hover: {
    plank: 'hover',
    fill: FILLS.raised,
    border: FILLS.frame,
    color: COLORS.text,
    underline: true,
  },
  focus: {
    plank: 'focus',
    fill: FILLS.raised,
    border: FILLS.focus,
    color: COLORS.highlight,
    underline: true,
  },
  pressed: {
    plank: 'pressed',
    fill: FILLS.pressed,
    border: FILLS.focus,
    color: COLORS.highlight,
    underline: true,
  },
  selected: {
    plank: 'focus',
    fill: FILLS.raised,
    border: FILLS.focus,
    color: COLORS.highlight,
    underline: true,
  },
  disabled: {
    plank: 'disabled',
    fill: FILLS.field,
    border: FILLS.field,
    color: COLORS.disabled,
    underline: false,
  },
};

const plankFrame = ({ plank }) => `button-${plank}`;

const iconHeight = (icon) => icon?.height ?? PIXEL_ICON_SIZE;

const iconSpace = (icon) => (icon?.width ? icon.width + SPACING.medium : 0);

function lookOf(flags) {
  if (flags.disabled) return LOOKS.disabled;
  if (flags.pressed) return LOOKS.pressed;
  if (flags.focused) return LOOKS.focus;
  if (flags.selected) return LOOKS.selected;
  if (flags.hovered) return LOOKS.hover;
  if (flags.primary) return LOOKS.primary;
  return LOOKS.normal;
}

function createIcon(scene, { name, color, frame }) {
  if (frame) return scene.add.image(0, 0, KIT_TEXTURE, frame).setOrigin(0);
  const icon = scene.add.graphics();
  drawPixelIcon(icon, name, { x: 0, y: 0, color });
  return icon;
}

function createPlank(scene) {
  const edges = [PLANK_EDGE, PLANK_EDGE, PLANK_EDGE, PLANK_EDGE];
  return scene.add
    .nineslice(0, 0, KIT_TEXTURE, plankFrame(LOOKS.normal), 0, 0, ...edges, true, false)
    .setOrigin(0);
}

function createParts(scene, config) {
  const plank = config.skin === BUTTON_SKINS.wood ? { plank: createPlank(scene) } : {};
  const box = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
  const underline = scene.add.rectangle(0, 0, 0, UNDERLINE_HEIGHT).setOrigin(0);
  const marker = scene.add.triangle(0, 0, 0, 0, MARKER.width, MARKER.height / 2, 0, MARKER.height);
  marker.setFillStyle(FILLS.focus);
  const text = scene.add.text(0, 0, config.label, config.style ?? TEXT_STYLES.body).setOrigin(0.5);
  const parts = { ...plank, box, underline, marker, text };
  if (config.icon) parts.icon = createIcon(scene, config.icon);
  Object.values(parts).forEach((part) => part.setDepth(config.depth));
  return parts;
}

function createInteraction(variant) {
  if (!isTouchDevice || TOUCH_MARGIN[variant] === 0) return { useHandCursor: true };
  return {
    hitArea: new Phaser.Geom.Rectangle(),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
  };
}

function layoutParts(parts, config) {
  const { plank, box, underline, marker, text, icon } = parts;
  const padding = PADDING[config.variant];
  const sideSpace = LABEL_MARGIN + iconSpace(icon);
  if (config.width) shrinkText(text, { width: config.width - sideSpace * 2 }, config.labelSize);
  const width = config.width ?? text.width + padding.x * 2;
  const height = Math.min(text.height + padding.y * 2, config.maxHeight);
  const left = config.x - width * config.origin[0];
  const top = config.y - height * config.origin[1];
  box.setPosition(left, top).setSize(width, height);
  plank?.setPosition(left, top).setSize(width, height);
  const margin = TOUCH_MARGIN[config.variant];
  config.interaction.hitArea?.setTo(-margin, -margin, width + margin * 2, height + margin * 2);
  text.setPosition(left + width / 2, top + height / 2);
  underline.setPosition(text.x - text.width / 2, top + height - UNDERLINE_HEIGHT);
  underline.setSize(text.width, UNDERLINE_HEIGHT);
  marker.setPosition(left - MARKER.gap - MARKER.width, top + height / 2 - MARKER.height / 2);
  marker.setOrigin(0);
  icon?.setPosition(left + SPACING.medium, Math.round(top + (height - iconHeight(icon)) / 2));
}

function definedEntries(config) {
  return Object.fromEntries(Object.entries(config).filter(([, value]) => value !== undefined));
}

export function createButton(scene, config) {
  const settings = {
    variant: BUTTON_VARIANTS.framed,
    origin: CENTERED,
    depth: 0,
    maxHeight: Infinity,
    ...definedEntries(config),
  };
  const parts = createParts(scene, settings);
  const { plank, box, underline, marker, text, icon } = parts;
  settings.labelSize = fontSizeOf(text);
  settings.interaction = createInteraction(settings.variant);
  layoutParts(parts, settings);
  const flags = {
    hovered: false,
    focused: false,
    pressed: false,
    selected: false,
    disabled: false,
    primary: Boolean(settings.primary),
  };
  const framed = settings.variant === BUTTON_VARIANTS.framed;

  function render() {
    const look = lookOf(flags);
    box.setFillStyle(look.fill, !plank && (framed || flags.selected) ? 1 : INVISIBLE);
    plank?.setFrame(plankFrame(look), false, false);
    if (framed && !plank) box.setStrokeStyle(BORDER_WIDTH, look.border);
    text.setColor(look.color);
    text.y = box.y + box.height / 2 + (flags.pressed ? PRESS_OFFSET : 0);
    marker.setVisible(flags.focused && !flags.disabled);
    underline.setFillStyle(look.border).setVisible(!framed && look.underline);
  }

  function set(changes) {
    Object.assign(flags, changes);
    render();
  }

  function activate() {
    scene.registry.get(AUDIO_KEY)?.play(SOUND_EVENTS.switch);
    settings.onPress?.();
  }

  function press() {
    if (flags.disabled) return;
    set({ pressed: true });
    scene.time.delayedCall(DURATIONS.press, () => {
      if (!box.active) return;
      set({ pressed: false });
      activate();
    });
  }

  box.setInteractive(settings.interaction);
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
    set({ hovered: true });
    settings.onHover?.();
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => set({ hovered: false, pressed: false }));
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    if (!flags.disabled) set({ pressed: true });
  });
  box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (!flags.pressed) return;
    set({ pressed: false });
    activate();
  });
  render();

  return {
    parts: Object.values(parts),
    press,
    setFocused: (focused) => set({ focused }),
    setSelected: (selected) => set({ selected }),
    setX(x) {
      settings.x = x;
      layoutParts(parts, settings);
    },
    setDisabled(disabled) {
      set({ disabled, pressed: false });
      if (disabled) box.disableInteractive();
      else box.setInteractive(settings.interaction);
    },
    setLabel(label) {
      text.setText(label);
      layoutParts(parts, settings);
      render();
    },
    shrinkLabel(ratio) {
      settings.labelSize = Math.floor(settings.labelSize * ratio);
      text.setFontSize(settings.labelSize);
      layoutParts(parts, settings);
    },
    isDisabled: () => flags.disabled,
    bounds: () => box.getBounds(),
    width: () => box.width,
    setVisible(visible) {
      [plank, box, text, icon].forEach((part) => part?.setVisible(visible));
      if (!visible) [underline, marker].forEach((part) => part.setVisible(false));
      else render();
    },
    destroy: () => Object.values(parts).forEach((part) => part.destroy()),
  };
}
