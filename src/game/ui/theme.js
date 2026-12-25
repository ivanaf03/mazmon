export const FONT = {
  family: 'monogram',
  url: 'assets/fonts/monogram-extended.ttf',
};

export const LOGO = {
  key: 'logo',
  url: 'assets/ui/logo.png',
  scale: 3,
};

export const FONT_SIZES = {
  body: '16px',
  title: '32px',
  display: '48px',
};

export const SIDE_PANEL_WIDTH = 56;

export const HUD_BADGE = { inset: 4, minimumWidth: 60, coveredAlpha: 0.25 };

export const SPACING = {
  hairline: 1,
  tiny: 2,
  small: 4,
  medium: 8,
  large: 12,
  wide: 16,
  section: 24,
};

const FAST = 120;
const MEDIUM = 250;
const SLOW = 500;

export const DURATIONS = {
  fast: FAST,
  medium: MEDIUM,
  slow: SLOW,
  press: FAST,
  hover: FAST,
  sceneFade: MEDIUM,
  tooltipDelay: SLOW,
  loadingGrace: MEDIUM,
  barFill: SLOW,
  cardOpen: MEDIUM,
  badgeFade: MEDIUM,
};

export const AMBIENT_LOOPS = {
  tipRotation: 3500,
  lanternFlicker: 900,
  backgroundDrift: 16000,
  titleFloat: 2400,
  noticeHold: 2000,
};

export const DEPTHS = {
  lowEffects: -15,
  effects: 900,
  healthBars: 950,
  projectiles: 1000,
  numbers: 1050,
  warnings: 1150,
};

export const COLORS = {
  text: '#f3e6cc',
  muted: '#b9a78f',
  highlight: '#ffb54d',
  disabled: '#9c8c78',
  danger: '#ff8a75',
  success: '#a6dd8a',
  info: '#8fc7ea',
  ink: '#1b1209',
  outline: '#0b0908',
  background: '#0b0908',
};

export const FILLS = {
  background: 0x0b0908,
  panel: 0x17120f,
  raised: 0x261d17,
  pressed: 0x3a2c20,
  cell: 0x261d17,
  hiddenCell: 0x0f0c0a,
  selection: 0xffb54d,
  focus: 0xffb54d,
  border: 0x3b2e25,
  frame: 0xa07a45,
  field: 0x0f0c0a,
  barTrack: 0x0f0c0a,
  barFill: 0x8cc66a,
  accent: 0xffb54d,
  danger: 0xd85a45,
  unknownType: 0x4a3d33,
  silhouette: 0x0b0908,
  divider: 0x3b2e25,
  exit: 0x0b0908,
  placeholder: 0xffffff,
  eliteOutline: 0xffb54d,
  coin: 0xffd84a,
  statusBackdrop: 0x17120f,
  secondPhaseAura: 0xfff1d6,
  lantern: { core: 0xffd27a, glow: 0xff9a3c },
  dim: { color: 0x050403, alpha: 0.7, strongAlpha: 0.85 },
  team: {
    defeated: { tint: 0x5a4f45, alpha: 0.5 },
    cooldown: { color: 0x050403, alpha: 0.6 },
  },
  bossBar: {
    track: 0x0f0c0a,
    frame: 0xa07a45,
    phases: { first: 0xd85a45, second: 0xf09a3c },
    shielded: 0xf3e6cc,
    mark: 0xffffff,
  },
  bossIntro: { band: 0x0b0908, accent: 0xd85a45 },
  minimap: {
    current: 0xffe3b0,
    visited: 0xa8957d,
    seen: 0x4a3d33,
    icons: { boss: 0xd85a45, rest: 0x8cc66a },
  },
  matchups: {
    effective: 0x5fb34a,
    neutral: 0x2a211a,
    resisted: 0xb8453f,
  },
};

const baseText = { fontFamily: FONT.family, fontSize: FONT_SIZES.body, color: COLORS.text };

export const TEXT_STYLES = {
  display: { ...baseText, fontSize: FONT_SIZES.display, color: COLORS.highlight },
  title: { ...baseText, fontSize: FONT_SIZES.title },
  body: baseText,
  muted: { ...baseText, color: COLORS.muted },
  accent: { ...baseText, color: COLORS.highlight },
  disabled: { ...baseText, color: COLORS.disabled },
  danger: { ...baseText, color: COLORS.danger },
  success: { ...baseText, color: COLORS.success },
  ink: { ...baseText, color: COLORS.ink },
  chip: { ...baseText, stroke: COLORS.outline, strokeThickness: 2 },
};

export const CAPSULE_MACHINE = {
  body: 0x3a2c20,
  trim: 0xa07a45,
  glass: 0x261d17,
  glassShine: 0xfff1d6,
  slot: 0x0b0908,
  lever: 0xd85a45,
  capsules: [0xd85a45, 0x8fc7ea, 0x8cc66a, 0xffb54d],
  capsuleShell: 0xf3e6cc,
};

export const ENVIRONMENT_SHADES = { outline: 0.3, shadow: 0.25, dust: 1.1 };

export const EFFECT_LIGHT = { highlight: 0xfff1d6, offset: { x: 1, y: 1 } };

export const READABILITY = {
  largeTextScale: 1.25,
  contrastStroke: 3,
  softColors: [COLORS.muted, COLORS.disabled],
};

export const RARITY_COLORS = {
  common: 0xb0b0c0,
  uncommon: 0x7ec850,
  rare: 0x4a90e8,
  veryRare: 0xa860e8,
  epic: 0xf08a30,
  legendary: 0xffd84a,
};

export const FEEDBACK_COLORS = {
  matchups: { effective: 0xffffff, neutral: 0xffffff, resisted: 0x707080 },
  critical: 0xffd84a,
  heal: 0x8cc66a,
  statuses: { burn: 0xf08030, slow: 0x98d8f8, stun: 0xf8d030, weaken: 0xee99ac },
  healthBar: { track: 0x15151f, player: 0x7ec850, enemy: 0xd04040 },
  numbers: {
    effective: '#ff9a3c',
    neutral: '#ffffff',
    resisted: '#9a9ab0',
    critical: '#ffd84a',
    taken: '#ff5050',
  },
  phaseTint: 0xff9a9a,
};

export const ROOM_SHADOW = { color: 0x0b0908, alpha: 0.3 };

export const ATTACK_OUTLINE = { color: 0x0b0908, width: 1, alphaScale: 2 };
