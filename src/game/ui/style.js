export const FONT = {
  family: 'monogram',
  url: 'assets/fonts/monogram-extended.ttf',
};

export const SIDE_PANEL_WIDTH = 80;

const BODY_SIZE = '16px';
const TITLE_SIZE = '32px';

export const COLORS = {
  text: '#e8e8f0',
  muted: '#8a8aa0',
  highlight: '#ffd84a',
  outline: '#15151f',
};

export const FILLS = {
  panel: 0x26263a,
  cell: 0x3a3a52,
  hiddenCell: 0x15151f,
  selection: 0xffd84a,
  field: 0x15151f,
  barTrack: 0x15151f,
  barFill: 0x7ec850,
  unknownType: 0x4a4a5a,
  silhouette: 0x0d0d14,
  divider: 0x3a3a52,
  exit: 0x0d0d14,
  bossBar: {
    track: 0x15151f,
    frame: 0x8a8aa0,
    phases: { first: 0xd04040, second: 0xf08a30 },
    shielded: 0xe8e8f0,
    mark: 0xffffff,
  },
  bossIntro: { band: 0x0d0d14, accent: 0xd04040 },
  minimap: {
    current: 0xffffff,
    visited: 0x9a9ab0,
    seen: 0x4a4a5a,
    icons: { boss: 0xd04040, rest: 0x7ec850 },
  },
  matchups: {
    effective: 0x5fb34a,
    neutral: 0x2a2a3c,
    resisted: 0xb8453f,
  },
};

export const TEXT_STYLES = {
  title: { fontFamily: FONT.family, fontSize: TITLE_SIZE, color: COLORS.text },
  body: { fontFamily: FONT.family, fontSize: BODY_SIZE, color: COLORS.text },
  muted: { fontFamily: FONT.family, fontSize: BODY_SIZE, color: COLORS.muted },
  chip: {
    fontFamily: FONT.family,
    fontSize: BODY_SIZE,
    color: COLORS.text,
    stroke: COLORS.outline,
    strokeThickness: 2,
  },
};
