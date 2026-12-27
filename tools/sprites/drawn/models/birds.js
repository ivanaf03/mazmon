import { ball, eyes, limb } from '../parts.js';

const PAIR = { both: true };

function tranquill() {
  const [gray, dark, pale, red] = ['#828299', '#4d4d64', '#d0d0db', '#f0496e'];
  const head = { center: [0, 13.4, 2.6], radii: [3.2, 3.1, 3.2] };
  return {
    parts: [
      ball('body', gray, [0, 7.6, 0], [4, 4.4, 5]),
      ball('body', pale, [0, 7.6, 2.2], [3, 4, 3.4]),
      limb(
        'leg',
        red,
        [
          [1.8, 3.6, 0.6],
          [2, 0.8, 1],
        ],
        [0.7, 0.7],
        PAIR,
      ),
      ball('leg', red, [2.1, 0.5, 1.8], [1.1, 0.6, 1.6], PAIR),
      ball('wing', dark, [4.4, 8.2, -1], [1.3, 3.2, 5], { ...PAIR, turn: [0.35, 0, 0] }),
      ball('wing', gray, [4.8, 9.6, 0], [1.1, 1.8, 3.4], { ...PAIR, turn: [0.35, 0, 0] }),
      ball('head', dark, head.center, head.radii),
      limb(
        'head',
        dark,
        [
          [0, 15.6, 1.4],
          [0, 18, -1.8],
        ],
        [1.6, 0.6],
      ),
      ball('head', red, [1.9, 14.2, 4], [1.4, 1.5, 1.4], PAIR),
      limb(
        'head',
        '#ffc04b',
        [
          [0, 12.8, 5.4],
          [0, 12, 8],
        ],
        [1.1, 0.4],
      ),
      eyes(head, [0.85, 0.22, 0.9], ['yk']),
      ball('tail', dark, [0, 6, -6.4], [2, 0.9, 3.6], { turn: [0.3, 0, 0] }),
    ].flat(),
  };
}

function trumbeak() {
  const [black, white, red, orange] = ['#404058', '#f9f6f6', '#f24936', '#ff8c4b'];
  const head = { center: [0, 14.4, 1.6], radii: [3.3, 3.3, 3.3] };
  return {
    parts: [
      ball('body', black, [0, 7.8, -0.4], [3.8, 4.6, 4.4]),
      ball('body', white, [0, 7.4, 1.4], [2.9, 4, 3.2]),
      ball('body', red, [0, 11, 2], [2.4, 1.3, 2]),
      limb(
        'leg',
        '#666682',
        [
          [1.7, 3.6, 0.4],
          [1.9, 0.8, 0.8],
        ],
        [0.7, 0.7],
        PAIR,
      ),
      ball('leg', '#666682', [2, 0.5, 1.7], [1.1, 0.6, 1.6], PAIR),
      ball('wing', black, [4.1, 8, -1], [1.2, 3.4, 4.6], { ...PAIR, turn: [0.4, 0, 0] }),
      ball('wing', white, [4.5, 6.6, -2.4], [1, 1, 2.6], { ...PAIR, turn: [0.4, 0, 0] }),
      ball('head', black, head.center, head.radii),
      ball('head', white, [2, 14.2, 3], [1.5, 1.9, 1.8], PAIR),
      limb(
        'head',
        black,
        [
          [0, 17, 0.6],
          [0, 19.4, -2.4],
        ],
        [1.7, 0.5],
      ),
      limb(
        'head',
        orange,
        [
          [0, 13.8, 4.6],
          [0, 13.2, 8.6],
        ],
        [1.6, 1],
      ),
      limb(
        'head',
        black,
        [
          [0, 13, 9.2],
          [0, 12.4, 10.6],
        ],
        [0.9, 0.4],
      ),
      eyes(head, [0.85, 0.18, 0.95], ['bk']),
      ball('tail', black, [0, 5.6, -5.6], [1.7, 0.9, 3.8], { turn: [0.3, 0, 0] }),
    ].flat(),
  };
}

function squawkabilly() {
  const [green, white, yellow, hair] = ['#46c946', '#f7fbf4', '#ffce42', '#546077'];
  const head = { center: [0, 14.6, 1.2], radii: [3.6, 3.5, 3.4] };
  return {
    parts: [
      ball('body', green, [0, 7.8, -0.2], [3.9, 4.8, 3.8]),
      ball('body', white, [0, 7.6, 1.4], [2.9, 4.2, 2.8]),
      limb(
        'leg',
        '#788392',
        [
          [1.7, 3.6, 0.4],
          [1.9, 0.8, 0.6],
        ],
        [0.7, 0.7],
        PAIR,
      ),
      ball('leg', '#788392', [2, 0.5, 1.5], [1.1, 0.6, 1.6], PAIR),
      ball('wing', green, [4.2, 8, -0.6], [1.2, 3.8, 3.4], { ...PAIR, turn: [0.3, 0, 0] }),
      ball('wing', yellow, [4.4, 5.2, -1.8], [1, 1.5, 2], { ...PAIR, turn: [0.3, 0, 0] }),
      ball('head', green, head.center, head.radii),
      ball('head', white, [1.7, 14.6, 2.6], [1.9, 2, 2], PAIR),
      ball('head', yellow, [0, 13.4, 5], [1.9, 2.1, 2.2]),
      ball('head', hair, [0, 18.6, 1.8], [3, 1.9, 3.4]),
      ball('head', hair, [0, 20, 3], [2.4, 1.7, 2.2]),
      eyes(head, [0.72, 0.24, 1], ['wk', 'wk']),
      ball('tail', green, [0, 4.4, -4.8], [1.5, 0.9, 4], { turn: [0.5, 0, 0] }),
    ].flat(),
  };
}

function espathra() {
  const [white, orange, lilac, teal] = ['#f5f2fd', '#ff9c4f', '#9c8ad1', '#53d5c3'];
  const head = { center: [0, 25, 3], radii: [2.7, 2.6, 3] };
  return {
    parts: [
      ball('body', lilac, [0, 11.4, -0.6], [4, 3.7, 5]),
      ball('body', white, [0, 13, -2], [4.2, 3, 4.6]),
      limb(
        'leg',
        orange,
        [
          [2, 9, 0],
          [2.6, 5.4, -0.8],
          [2.4, 1, 0.4],
        ],
        [1.3, 0.8],
        PAIR,
      ),
      ball('leg', '#53478c', [2.4, 0.6, 1.4], [1.2, 0.7, 2], PAIR),
      ball('wing', white, [4.4, 11.4, -1.4], [1.1, 3, 4.4], { ...PAIR, turn: [0.4, 0, 0] }),
      limb(
        'body',
        orange,
        [
          [0, 13, 3],
          [0, 17, 4.2],
          [0, 22, 2.8],
        ],
        [1.5, 1.2],
      ),
      ball('body', lilac, [0, 18, 3.8], [1.8, 0.9, 1.8]),
      ball('head', lilac, head.center, head.radii),
      ball('head', white, [0, 26.6, 1.6], [3.4, 2.6, 3.2]),
      ball('head', white, [2.6, 23.8, 0], [1.2, 3, 2.2], PAIR),
      limb(
        'head',
        lilac,
        [
          [0, 24.4, 5.4],
          [0, 23.8, 8],
        ],
        [1.2, 0.5],
      ),
      eyes(head, [0.85, 0.12, 0.95], ['ck', 'cy']),
      ball('tail', teal, [2, 12.6, -7], [1.6, 0.8, 3.2], { ...PAIR, turn: [0.5, 0.3, 0] }),
      ball('tail', white, [0, 13.6, -7], [1.8, 0.9, 3.6], { turn: [0.6, 0, 0] }),
    ].flat(),
  };
}

function flamigo() {
  const [pink, deep, black, pale] = ['#ff86a6', '#de4e78', '#473b58', '#ffdbe3'];
  const head = { center: [0, 25, 2.6], radii: [2.5, 2.4, 2.7] };
  return {
    parts: [
      ball('body', pink, [0, 13, -1], [3.7, 3.4, 4.8]),
      limb(
        'leg',
        deep,
        [
          [1.4, 10.4, -0.4],
          [1.8, 6, 0.4],
          [1.7, 0.9, 0],
        ],
        [0.8, 0.7],
        PAIR,
      ),
      ball('leg', deep, [1.8, 0.5, 1.1], [1.1, 0.6, 1.7], PAIR),
      ball('wing', pink, [3.8, 13.2, -1.6], [1.2, 2.8, 4.4], { ...PAIR, turn: [0.3, 0, 0] }),
      ball('wing', black, [4, 11.6, -4.4], [0.9, 1.3, 2.6], { ...PAIR, turn: [0.3, 0, 0] }),
      limb(
        'body',
        pink,
        [
          [0, 14, 2.6],
          [0, 17.4, 4.6],
          [0, 20, 2],
          [0, 23.6, 1.6],
        ],
        [1.5, 1.1],
      ),
      ball('head', pink, head.center, head.radii),
      ball('head', pale, [0, 24.8, 4.2], [1.9, 1.8, 1.6]),
      limb(
        'head',
        black,
        [
          [0, 24.2, 5.8],
          [0, 21.6, 7.4],
        ],
        [1.5, 0.8],
      ),
      eyes(head, [0.85, 0.2, 0.9], ['yk']),
      ball('tail', deep, [0, 13.6, -6.2], [1.6, 0.9, 2.4], { turn: [0.4, 0, 0] }),
    ].flat(),
  };
}

export const BIRDS = {
  520: tranquill,
  732: trumbeak,
  931: squawkabilly,
  956: espathra,
  973: flamigo,
};
