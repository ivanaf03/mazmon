import { flat, framesOf } from './kit/biome.js';
import { drawSigil } from './kit/sigil.js';

const SIGIL_TILES = 7;
const SIGIL_FRAMES = 4;
const FRAME_MS = 340;
const STONES = {
  earth: [0x4d392c, 0x60483a, 0x745a49, 0x896d59, 0xa48872],
  slate: [0x3c424d, 0x4c535f, 0x5e6672, 0x727a86, 0x8f97a2],
  night: [0x201c33, 0x2b2643, 0x373154, 0x453f67, 0x5d5682],
  ember: [0x2b2226, 0x3a2e32, 0x4a3b3f, 0x5c4a4d, 0x776264],
  sand: [0x8a6d4a, 0x9f805a, 0xb3946c, 0xc6a881, 0xddc3a0],
  frost: [0x6f8bab, 0x86a2be, 0x9db8d0, 0xb6cee0, 0xd8e8f2],
  moss: [0x2f4233, 0x3c523f, 0x4a634c, 0x5a755a, 0x769071],
};
const SIGILS = {
  badlands: {
    type: 'fighting',
    stone: STONES.earth,
    glow: [0xa8323f, 0xd9484f, 0xf6776a, 0xffc0a8],
  },
  canyon: { type: 'ground', stone: STONES.sand, glow: [0x8f4a26, 0xb8622f, 0xdf8443, 0xffc98c] },
  cave: { type: 'rock', stone: STONES.slate, glow: [0xa08a52, 0xc7ad67, 0xe6d08c, 0xfff3c8] },
  coast: { type: 'water', stone: STONES.sand, glow: [0x2a6fc0, 0x3f8fe0, 0x72b8f5, 0xd0efff] },
  crypt: { type: 'ghost', stone: STONES.night, glow: [0x3f6ad8, 0x5fa5f2, 0x9fdcff, 0xf0fcff] },
  dusk: { type: 'dark', stone: STONES.night, glow: [0x9b2a74, 0xd83a8f, 0xff7ec0, 0xffd8ee] },
  forest: { type: 'grass', stone: STONES.moss, glow: [0x5aa945, 0x7fca58, 0xaee87c, 0xeaffc4] },
  foundry: { type: 'steel', stone: STONES.ember, glow: [0x7c97a8, 0xa2bac8, 0xcadbe4, 0xffffff] },
  garden: { type: 'fairy', stone: STONES.moss, glow: [0xd866b4, 0xf08fd0, 0xffbde6, 0xffeefa] },
  lair: { type: 'dragon', stone: STONES.ember, glow: [0x3b5fd6, 0x5c86f5, 0x94b4ff, 0xe2ecff] },
  meadow: { type: 'normal', stone: STONES.earth, glow: [0xbfae84, 0xdccba0, 0xf3e7c4, 0xffffff] },
  peaks: { type: 'flying', stone: STONES.slate, glow: [0x7f9be0, 0xa4bcf4, 0xcfdeff, 0xffffff] },
  powerplant: {
    type: 'electric',
    stone: STONES.slate,
    glow: [0xd6a515, 0xf6c92e, 0xffe36e, 0xfffbd0],
  },
  ruins: { type: 'psychic', stone: STONES.earth, glow: [0xd34f7e, 0xf27499, 0xffa6bb, 0xffe6ec] },
  snow: { type: 'ice', stone: STONES.frost, glow: [0x2f8fc4, 0x3fb4dc, 0x84dcf0, 0xffffff] },
  swamp: { type: 'poison', stone: STONES.moss, glow: [0x8c3fb0, 0xb05ad2, 0xd48cf0, 0xf6dcff] },
  thicket: { type: 'bug', stone: STONES.moss, glow: [0x96b321, 0xb8d437, 0xdcf06c, 0xfaffc8] },
  volcano: { type: 'fire', stone: STONES.ember, glow: [0xc94a1e, 0xf27a28, 0xffb347, 0xfff0a8] },
};

export function withSigil(biome) {
  const style = SIGILS[biome.id];
  if (!style) return biome;
  const frames = framesOf(SIGIL_FRAMES, (frame) => drawSigil(frame, style));
  const sigil = flat(SIGIL_TILES, SIGIL_TILES, frames, { frameMs: FRAME_MS });
  return { ...biome, props: { ...biome.props, sigil } };
}
