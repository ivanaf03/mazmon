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

export const SIDE_PANEL_WIDTH = 72;

export const HUD_MINIMAP = { inset: 4, coveredAlpha: 0.25 };

export const FLOOR_STRIP = { blinkAlpha: 0.2, blinkRepeat: 3 };

export const HUD_STRIP = { height: 12, textY: 4 };

export const HUD_DEPTHS = { map: -1, glint: 1, stats: 2, card: 3 };

export const HEALTH_LEVELS = { warning: 0.5, danger: 0.25 };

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
  pageFade: FAST,
  ballFade: MEDIUM,
  tooltipDelay: SLOW,
  loadingGrace: MEDIUM,
  barFill: SLOW,
  cardOpen: MEDIUM,
  minimapFade: MEDIUM,
};

export const AMBIENT_LOOPS = {
  tipRotation: 3500,
  lightFlicker: 900,
  shrinePulse: 900,
  eyesAway: 1600,
  eyesStare: 1300,
  titleFloat: 2400,
  splashPulse: 700,
  noticeHold: 2000,
  ballRock: 1800,
  blinkEvery: 3200,
  smokeEvery: 1400,
  slotGlow: 1100,
  coinFloat: 900,
  crankCue: 2400,
  machineGlow: 1500,
  exitPulse: 1000,
  finaleDoorPulse: 1400,
  guardianPulse: 1200,
  evolutionGlow: 1200,
  mapPulse: 1000,
  speedLine: 900,
};

export const DEPTHS = {
  floorMarks: -17,
  lowEffects: -15,
  effects: 900,
  projectiles: 1000,
  surroundings: 1100,
  warnings: 1150,
  healthBars: 1160,
  numbers: 1170,
  speech: 1175,
  touch: 1180,
  interface: 1200,
  notices: 1250,
  iris: 3000,
};

export const COLORS = {
  plate: 'rgba(11, 9, 8, 0.8)',
  text: '#f3e6cc',
  muted: '#b9a78f',
  highlight: '#ffb54d',
  disabled: '#9c8c78',
  danger: '#ff8a75',
  dangerousLevel: '#ff5c4a',
  success: '#a6dd8a',
  info: '#8fc7ea',
  ink: '#1b1209',
  outline: '#0b0908',
  background: '#0b0908',
};

const CURSOR_CREAM = { light: 0xffffff, mid: 0xf3e6cc, dark: 0xb9a78f, accent: 0xa07a45 };
const CURSOR_GOLD = { light: 0xffe9a8, mid: 0xffb54d, dark: 0xd9803c, accent: 0xf3e6cc };

export const CURSOR_ART = {
  shared: { outline: 0x0b0908, accentDark: 0xb9a78f },
  hand: { idle: CURSOR_CREAM, use: CURSOR_GOLD },
  arrow: { idle: CURSOR_CREAM, use: CURSOR_GOLD },
  crosshair: { idle: { ...CURSOR_CREAM, accent: 0xff5c4a }, use: CURSOR_GOLD },
  dot: { idle: CURSOR_CREAM, use: CURSOR_GOLD },
  sword: {
    idle: { light: 0xffffff, mid: 0xc9d6e2, dark: 0x7f93a8, accent: 0xa07a45 },
    use: CURSOR_GOLD,
  },
  ball: {
    idle: { light: 0xffb3a6, mid: 0xe5484d, dark: 0xa82c3a, accent: 0xf3e6cc },
    use: CURSOR_GOLD,
  },
  ring: {
    idle: { light: 0xff8a75, mid: 0xff3b3b, dark: 0xb3202c, accent: 0xffffff },
    use: { ...CURSOR_GOLD, accent: 0xffffff },
  },
};

export const FILLS = {
  background: 0x0b0908,
  surroundings: 0x8a8a8a,
  cellar: 0x8a8a8a,
  cellarDusk: 0x4c4c4c,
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
  exitRim: 0xa07a45,
  exitGlow: 0xffb54d,
  finaleDoor: 0xd85a45,
  reinforcement: 0xff8a75,
  placeholder: 0xffffff,
  coin: 0xffd84a,
  crack: { dark: 0x0b0908, light: 0xf3e6cc, lightAlpha: 0.35 },
  pedestal: { top: 0x8e877e, side: 0x5e5a55, base: 0x3a3836 },
  statusBackdrop: 0x17120f,
  secondPhaseAura: 0xfff1d6,
  accountStatus: {
    guest: 0xd85a45,
    syncing: 0xffb54d,
    synced: 0x8cc66a,
    offline: 0xf09a3c,
    expired: 0xd85a45,
    outdated: 0xf09a3c,
  },
  silk: 0xf3e6cc,
  restLight: { dim: 0x6cbc5e, strong: 0x5fe06a, radiant: 0xa8ff8a },
  warmLight: { core: 0xffd27a, glow: 0xff9a3c },
  irisBall: { top: 0xb8342b, bottom: 0xd9cfbd, band: 0x1b1612 },
  dim: { color: 0x050403, alpha: 0.7, strongAlpha: 0.85, curtainAlpha: 0.96 },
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
  plate: { color: 0x0b0908, alpha: 0.8 },
  bossIntro: { band: 0x0b0908, accent: 0xd85a45 },
  health: { good: 0x8cc66a, warning: 0xf09a3c, danger: 0xd85a45, trail: 0xfff1d6 },
  minimap: {
    states: { current: 0xffe3b0, combat: 0xff8a75, cleared: 0xb9a78f, unexplored: 0x5a4c40 },
    rooms: { current: 0x5a4526, combat: 0x5a2a20, cleared: 0x5e4a38, unexplored: 0x17120f },
    link: 0xb9a78f,
    unknown: 0x9c8c78,
    entrance: 0xffb54d,
    markers: {
      boss: 0xd85a45,
      guardian: 0xffa23a,
      exit: 0xffffff,
      rest: 0x8cc66a,
      item: 0x4fd6c8,
      ally: 0xff8ad0,
      treasure: 0xffd84a,
      trade: 0x9be25a,
      horde: 0xff5c7a,
      altar: 0xb98cff,
      dojo: 0xf2a07a,
      lookout: 0x6fb3ff,
      garden: 0x7fe0a0,
      champion: 0xffe08a,
      nest: 0xff7a2e,
    },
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
  plate: { ...baseText, backgroundColor: COLORS.plate, padding: { x: SPACING.small, y: 0 } },
};

export const CAPSULE_ART = {
  outline: 0x0b0908,
  violet: { dark: 0x2a1a3a, mid: 0x45295e, light: 0x6a4290 },
  roof: { dark: 0x1e1229, mid: 0x34204a, light: 0x4e3270 },
  brass: { dark: 0x6e4a22, mid: 0xa07a45, light: 0xd9a865 },
  glass: { dark: 0x120e18, mid: 0x1c1626, light: 0x2a2238, shine: 0xfff1d6 },
  gem: { dark: 0x1f8a80, mid: 0x4fd6c8, light: 0xb8fff4 },
  mouth: { dark: 0x0b0908, teeth: 0xf3e6cc },
  steel: { dark: 0x3a3836, mid: 0x5e5a55, light: 0x8e877e },
  amber: { dark: 0xc0703c, mid: 0xffb54d, light: 0xffe3b0 },
  ball: {
    shell: { dark: 0xa89e90, mid: 0xe8e2d6, light: 0xffffff },
    band: 0x1b1612,
    button: { closed: 0xe8e2d6, lit: 0xfff1a8, open: 0xffffff },
    kinds: {
      poke: { dark: 0x9c1c1c, mid: 0xe03a2e, light: 0xff7a5c, mark: null },
      great: { dark: 0x1c4a9c, mid: 0x3a78e0, light: 0x7ab2ff, mark: 0xe03a2e },
      ultra: { dark: 0x1b1612, mid: 0x34302b, light: 0x5c564e, mark: 0xffd84a },
      luxury: { dark: 0x1b1612, mid: 0x2a2420, light: 0x4a403a, mark: 0xe03a2e },
      beast: { dark: 0x1c3e8a, mid: 0x3a64c8, light: 0x7a9cf0, mark: 0xffd84a },
      master: { dark: 0x4a1c6e, mid: 0x7a3aa8, light: 0xb07ae0, mark: 0xff7ad0 },
    },
  },
  light: 0xffffff,
  coin: { dark: 0xa07a1e, mid: 0xffd84a, light: 0xfff1a8 },
  workshop: {
    mortar: 0x090706,
    stone: { dark: 0x13100e, mid: 0x1a1613, light: 0x221d19 },
    wood: { dark: 0x1c130c, mid: 0x2a1c11, light: 0x382616 },
    metal: { dark: 0x26231f, mid: 0x38342f, light: 0x4e4943 },
    chain: 0x2e2a26,
  },
};

export const REST_ART = {
  outline: 0x0b0908,
  stone: { dark: 0x3a3836, mid: 0x5e5a55, light: 0x8e877e },
  wood: { dark: 0x3a2616, mid: 0x5a3f26, light: 0x8a6a44 },
  shade: 0x1a120c,
  leaf: { dark: 0x1f4a2c, mid: 0x2f6e3c, light: 0x57a04e },
  rope: { mid: 0xc9b98f, light: 0xf3e6cc },
  crystal: {
    off: { dark: 0x141c18, mid: 0x1c2822, light: 0x3a4a40 },
    dim: { dark: 0x1a3e24, mid: 0x285a34, light: 0x4f8a50 },
    strong: { dark: 0x1f6a34, mid: 0x2f9446, light: 0x7ad880 },
    radiant: { dark: 0x3fb84e, mid: 0x74e070, light: 0xd8ffc0 },
  },
  spark: { dim: 0xb4e89a, strong: 0xe0ffc8, radiant: 0xffffff },
};

export const NEST_ART = {
  outline: 0x1b0c08,
  shell: { dark: 0x8e2410, mid: 0xd2431c, light: 0xf5805a },
  rim: { dark: 0xc79a5a, mid: 0xf4d9a0, light: 0xfff4d2 },
  bleached: { dark: 0x84765f, mid: 0xb0a389, light: 0xd6cab0 },
  hole: 0x35100a,
  shine: 0xffffff,
  straw: { dark: 0x7a5420, mid: 0xb5842f, light: 0xe6bd5a },
  hollow: 0x5a3a18,
  egg: { dark: 0xc9a86a, mid: 0xf6e3b0, light: 0xfffbe4 },
  clay: { dark: 0x7c3d22, mid: 0xb4643a, light: 0xdd9560 },
  juice: { dark: 0x8a1f56, mid: 0xd03a7c, light: 0xff86b4 },
};

export const CAPSULE_MACHINE = {
  neutralLight: 0xffd27a,
  slotGlow: 0xffd84a,
  coin: 0xffd84a,
  crankRing: 0xffb54d,
  smoke: 0x8a8094,
  dust: 0xffd27a,
  silhouette: 0xfff1d6,
  shelfSlot: 0x0f0c0a,
};

export const ENVIRONMENT_SHADES = { outline: 0.3, shadow: 0.25, dust: 1.1 };

export const AMBIENCE_COLORS = {
  fireflies: 0xf4f29a,
  sparks: 0x9ff4ff,
  embers: [0xffb347, 0xff6a2b, 0xffe08a],
  snow: 0xffffff,
  petals: [0xffb7d5, 0xff8fbd, 0xffe3ef],
  spores: [0xc58af0, 0xd6f08a],
  motes: [0xe7b8ff, 0xfff4c9],
  dust: [0xe8cfa0, 0xc9a877],
  feathers: [0xffffff, 0xd5e8ff],
  wisps: [0x8ad4ff, 0xb5a4ff],
  breeze: [0xffffff, 0xfff1b8],
};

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

export const SPEECH_BUBBLE = { fill: 0xf3e6cc, outline: 0x1b1209 };

export const FEEDBACK_COLORS = {
  matchups: { effective: 0xffffff, neutral: 0xffffff, resisted: 0x707080 },
  critical: 0xffd84a,
  heal: 0x8cc66a,
  statuses: {
    burn: 0xf08030,
    toxin: 0xc06ae0,
    slow: 0x98d8f8,
    freeze: 0xe4fbff,
    stun: 0xf8d030,
    paralyze: 0xfff07a,
    weaken: 0xee99ac,
    rend: 0x9a7cf0,
    webbed: 0xc3d050,
    rage: 0xff8a75,
    haste: 0xb8e986,
    barrier: 0x8fd3ff,
  },
  held: 0xffd27a,
  stagger: 0xd8b070,
  healthBar: { track: 0x15151f, player: 0x7ec850, enemy: 0xd04040 },
  numbers: {
    effective: '#ff9a3c',
    neutral: '#ffffff',
    resisted: '#9a9ab0',
    critical: '#ffd84a',
    taken: '#ff5050',
  },
  phaseTint: 0xff9a9a,
  survivorTint: 0xffc24d,
};

export const ROOM_SHADOW = { color: 0x0b0908, alpha: 0.3 };

export const TEAM_RINGS = { player: 0x4aa8ff, enemy: 0xff4a4a };

export const TEAM_OUTLINES = { player: 0xf3e6cc, enemy: 0x5c1212 };

export const FOOT_LIGHTS = { player: 0xffc46b, enemy: 0xff4a3c };

export const ATTACK_OUTLINE = { color: 0x0b0908, width: 1, alphaScale: 2 };

export const ELEMENT_ART = {
  fire: { crust: [0x2b100c, 0x4a1a10, 0x6e2a14], glint: 0xfff6cf },
  flying: { air: 0x5a4c94, plume: 0xf7f2ff, quill: 0xa98ff3 },
  normal: { deep: 0x3a3424, shade: 0x6b6040, glint: 0xffffff },
  water: { deep: 0x152460, shade: 0x26428f, glint: 0xffffff },
  grass: { deep: 0x14300f, shade: 0x255a20, glint: 0xf3ffd0, bloom: 0xf27ca2 },
  electric: { deep: 0x3a2608, shade: 0x7a520e, glint: 0xffffff },
  ice: { deep: 0x1f4a63, shade: 0x35738f, glint: 0xffffff },
  fighting: { deep: 0x2c0a0c, shade: 0x551214, glint: 0xffe6c8 },
  poison: { deep: 0x270a30, shade: 0x43164c, glint: 0xffe4ff },
  ground: { deep: 0x3a2410, shade: 0x68481f, glint: 0xfff6d6 },
  psychic: { deep: 0x3c0c38, shade: 0x741c52, glint: 0xffffff },
  bug: { deep: 0x2a3008, shade: 0x515c0e, glint: 0xffffff, wing: 0xdff2ff },
  rock: { deep: 0x2a2212, shade: 0x4a3f1c, glint: 0xfff5c4 },
  ghost: { deep: 0x140c24, shade: 0x281b40, glint: 0xffe14a },
  dragon: { deep: 0x160a4a, shade: 0x2c148a, glint: 0xf0eaff },
  dark: { deep: 0x100c12, shade: 0x261c22, glint: 0xfff2e4, blood: 0xc02a3c },
  steel: { deep: 0x2a2c3e, shade: 0x4c4e66, glint: 0xffffff, spark: 0xffd257 },
  fairy: { deep: 0x4a1f48, shade: 0x7c3a6a, glint: 0xffffff, heart: 0xffd66b },
};

export const ATTACK_ART = {
  outline: 0x0b0908,
  normal: { dark: 0x9a8f58, mid: 0xddd6a2, light: 0xfffbe0 },
  fire: { dark: 0xc2401c, mid: 0xee8130, light: 0xffdc6a },
  water: { dark: 0x3a5fc4, mid: 0x6390f0, light: 0xd2e4ff },
  grass: { dark: 0x3f8a35, mid: 0x7ac74c, light: 0xc8f08e },
  electric: { dark: 0xd29a14, mid: 0xf7d02c, light: 0xfffbd0 },
  ice: { dark: 0x4f9fb0, mid: 0x96d9d6, light: 0xf0ffff },
  fighting: { dark: 0x8a1f1c, mid: 0xc22e28, light: 0xf59a80 },
  poison: { dark: 0x64246a, mid: 0xa33ea1, light: 0xeaa0ea },
  ground: { dark: 0x9a7434, mid: 0xe2bf65, light: 0xfbe8ac },
  flying: { dark: 0x7860c0, mid: 0xa98ff3, light: 0xeee6ff },
  psychic: { dark: 0xb02c62, mid: 0xf95587, light: 0xffd0de },
  bug: { dark: 0x7d8c14, mid: 0xc3d050, light: 0xf6f3d8 },
  rock: { dark: 0x6e6020, mid: 0xb6a136, light: 0xe8da8c },
  ghost: { dark: 0x3e2c5a, mid: 0x735797, light: 0xc4a8ec },
  dragon: { dark: 0x4a1fc0, mid: 0x6f35fc, light: 0xc0aaff },
  dark: { dark: 0x44332a, mid: 0x705746, light: 0xe6d2bc },
  steel: { dark: 0x72728e, mid: 0xb7b7ce, light: 0xf6f6ff },
  fairy: { dark: 0xb05a86, mid: 0xe08fb8, light: 0xffe4f0 },
};
