import { ball, eyes, limb, mark } from '../parts.js';

const PAIR = { both: true };

function simisear() {
  const [red, cream, yellow, white] = ['#fa4c37', '#ffe8b1', '#ffc642', '#fff8f0'];
  const face = { center: [0, 13, 2], radii: [4.4, 3, 3.2] };
  return {
    parts: [
      ball('body', cream, [0, 6.5, 0], [3.2, 3.8, 2.8]),
      ball('body', white, [1.9, 9.6, 1.2], [2.3, 1.5, 2], PAIR),
      limb(
        'leg',
        red,
        [
          [1.8, 4.5, 0],
          [2.6, 1.2, 0.4],
        ],
        [1.7, 1.4],
        PAIR,
      ),
      ball('leg', yellow, [2.7, 0.8, 1.6], [1.6, 0.9, 2.1], PAIR),
      limb(
        'arm',
        red,
        [
          [3, 8.6, 0],
          [5, 5.4, 0.8],
        ],
        [1.3, 1.5],
        PAIR,
      ),
      ball('arm', yellow, [5.2, 4.6, 1], [1.4, 1.3, 1.4], PAIR),
      ball('head', red, [0, 14.5, -0.4], [5, 4.4, 4.2]),
      ball('head', cream, face.center, face.radii),
      ball('head', yellow, [5.6, 13.6, -0.2], [1.8, 2.3, 1], PAIR),
      ball('head', red, [3.8, 18, -0.4], [2.4, 2.2, 2.2], PAIR),
      ball('head', red, [0, 19.6, -0.2], [3, 2.8, 2.6]),
      limb(
        'head',
        red,
        [
          [0.4, 21.6, 0],
          [2, 24, 0],
          [-0.4, 25, 0],
        ],
        [1.5, 0.6],
      ),
      eyes(face, [0.5, 0.25, 1], ['wk', 'wk']),
      mark(face, [0, -0.45, 1], ['mm']),
      limb(
        'tail',
        red,
        [
          [0, 4, -2],
          [0, 4.5, -5.5],
          [0, 9.5, -7],
        ],
        [0.9, 1.1],
      ),
      ball('tail', red, [0, 11.5, -7], [2, 2.6, 2]),
    ].flat(),
  };
}

function simipour() {
  const [blue, cream, deep, white] = ['#49c6f0', '#ffe9b9', '#1d99e0', '#f0f9ff'];
  const face = { center: [0, 13, 2], radii: [4.2, 3.2, 3.2] };
  return {
    parts: [
      ball('body', cream, [0, 6.5, 0], [2.9, 3.8, 2.6]),
      ball('body', white, [0, 9.4, 1.4], [2.8, 1.4, 1.8]),
      limb(
        'leg',
        blue,
        [
          [1.7, 4.5, 0],
          [2.3, 1.2, 0.4],
        ],
        [1.6, 1.3],
        PAIR,
      ),
      ball('leg', cream, [2.4, 0.8, 1.6], [1.5, 0.9, 2], PAIR),
      limb(
        'arm',
        blue,
        [
          [2.7, 8.6, 0.4],
          [4.4, 5.4, 1.2],
        ],
        [1.1, 1.2],
        PAIR,
      ),
      ball('arm', cream, [4.6, 4.6, 1.4], [1.3, 1.2, 1.3], PAIR),
      ball('head', blue, [0, 15, -0.6], [5, 4.6, 4.2]),
      ball('head', cream, face.center, face.radii),
      ball('head', blue, [0, 18.4, 0], [4.4, 3, 3.6]),
      limb(
        'head',
        blue,
        [
          [4, 18, -0.6],
          [6.6, 14.5, -0.8],
          [6, 10, -0.8],
        ],
        [1.9, 1.9],
        PAIR,
      ),
      ball('head', deep, [6.2, 8.8, -0.6], [1.7, 1.5, 1.7], PAIR),
      eyes(face, [0.48, 0.2, 1], ['wk', 'wk']),
      mark(face, [0, -0.45, 1], ['mm']),
      limb(
        'tail',
        blue,
        [
          [0, 4, -2],
          [0, 4, -5.5],
          [0, 8, -7.4],
        ],
        [0.9, 0.9],
      ),
      ball('tail', deep, [0, 10, -7.4], [2.2, 2.2, 1.9]),
    ].flat(),
  };
}

function throh() {
  const [red, white, black] = ['#e04440', '#fbf9f4', '#343446'];
  const head = { center: [0, 20, 0.8], radii: [4, 4.4, 3.8] };
  return {
    parts: [
      ball('body', white, [0, 11.5, 0], [5.8, 6, 4.2], {
        paint: [
          [1, -0.62, -0.34, black],
          [0, -0.12, 0.12, black],
        ],
      }),
      ball('body', white, [4.2, 15, 0], [2.8, 2.6, 2.8], PAIR),
      limb(
        'leg',
        white,
        [
          [2.9, 6, 0],
          [3.6, 2.2, 0.2],
        ],
        [2.5, 2.1],
        PAIR,
      ),
      ball('leg', red, [3.7, 0.9, 1.4], [2, 1.1, 2.6], PAIR),
      limb(
        'arm',
        white,
        [
          [5.8, 15, 0],
          [7.8, 11.6, 0.6],
        ],
        [2.3, 1.9],
        PAIR,
      ),
      limb(
        'arm',
        red,
        [
          [8, 11, 0.8],
          [7.6, 8, 2.2],
        ],
        [1.8, 2],
        PAIR,
      ),
      ball('head', red, head.center, head.radii),
      ball('head', red, [4, 19.6, 0], [0.9, 1.3, 0.8], PAIR),
      mark(head, [0, 0.62, 1], ['kkkkkkk']),
      eyes(head, [0.42, 0.18, 1], ['wk']),
      eyes(head, [0.42, 0.42, 1], ['kk']),
      mark(head, [0, -0.5, 1], ['mmmm']),
    ].flat(),
  };
}

function gumshoos() {
  const [brown, cream, blond, dark] = ['#af7042', '#f7dfa8', '#f5d166', '#6e452e'];
  const head = { center: [0, 18, 1.6], radii: [4.2, 3.7, 4.2] };
  return {
    parts: [
      ball('body', brown, [0, 9.5, 0], [4, 7, 3.4]),
      ball('body', cream, [0, 9, 1.4], [2.7, 6, 2.6]),
      ball('body', cream, [0, 13.4, 1.2], [3.2, 2.2, 2.6]),
      limb(
        'leg',
        brown,
        [
          [2.4, 4, 0],
          [2.9, 1.4, 0.4],
        ],
        [1.9, 1.5],
        PAIR,
      ),
      ball('leg', dark, [3, 0.8, 1.6], [1.6, 0.9, 2.2], PAIR),
      limb(
        'arm',
        brown,
        [
          [3.6, 13, 0.2],
          [5.4, 8.8, 1.6],
        ],
        [1.5, 1.2],
        PAIR,
      ),
      ball('arm', dark, [5.5, 8, 2], [1.4, 1.3, 1.4], PAIR),
      ball('head', brown, head.center, head.radii),
      ball('head', cream, [0, 16.6, 4], [2.6, 1.8, 2.6]),
      ball('head', blond, [0, 20.6, 1.6], [4.6, 2.2, 4.4]),
      ball('head', dark, [4, 18.8, -0.4], [1, 1.4, 1], PAIR),
      mark(head, [0, 0.05, 1], ['k']),
      eyes(head, [0.5, 0.12, 1], ['kk', 'wk']),
      mark(head, [0, -0.6, 1], ['wkwkw']),
      limb(
        'tail',
        brown,
        [
          [0, 3, -2.4],
          [0, 2.6, -8],
          [0, 5.5, -12],
        ],
        [2, 2.4],
      ),
      limb(
        'tail',
        blond,
        [
          [0, 6, -12.4],
          [0, 8, -13.6],
        ],
        [2, 0.8],
      ),
    ].flat(),
  };
}

function oranguru() {
  const [white, gray, purple, gold] = ['#f7f5f9', '#69698c', '#9b40bd', '#f2a736'];
  const face = { center: [0, 17.8, 4.4], radii: [3.7, 3.6, 2.4] };
  return {
    parts: [
      ball('body', white, [0, 9, -0.4], [6.4, 7.4, 5]),
      ball('body', purple, [0, 13, -1.6], [6.8, 3.6, 4.4]),
      ball('body', gray, [0, 7, 3], [3, 3.6, 2.2]),
      ball('leg', white, [3.4, 2.4, 1], [2.4, 2.4, 2.6], PAIR),
      ball('leg', gray, [3.8, 0.9, 2.8], [1.7, 1, 2], PAIR),
      limb(
        'arm',
        white,
        [
          [6, 13, 0],
          [8.6, 7.4, 1],
        ],
        [2.6, 2.3],
        PAIR,
      ),
      ball('arm', gray, [8.8, 5, 1.6], [1.9, 1.9, 1.9], PAIR),
      ball('arm', '#58b347', [10.6, 5, 3], [1.4, 3.8, 1], { turn: [0.6, 0, 0] }),
      ball('head', white, [0, 18, 0], [5.2, 5.4, 4.4]),
      ball('head', white, [0, 13, 2.2], [3.2, 2.4, 2]),
      ball('head', gray, face.center, face.radii),
      ball('head', gold, [0, 22, 3.6], [1.2, 1.4, 1.2]),
      eyes(face, [0.55, 0.3, 1], ['yk']),
      mark(face, [0, -0.45, 1], ['kkk']),
    ].flat(),
  };
}

function zarude() {
  const [black, gray, green, face] = ['#414153', '#7b7b8b', '#49a544', '#afafb9'];
  const head = { center: [0, 21.4, 2.6], radii: [4, 3.6, 3.8] };
  return {
    parts: [
      ball('body', black, [0, 12.6, 0], [4.8, 6, 3.8]),
      ball('body', gray, [0, 12.6, 1.6], [3, 4.4, 2.8]),
      ball('body', black, [4, 16.4, 0], [3, 2.8, 2.8], PAIR),
      limb(
        'leg',
        black,
        [
          [2.8, 8, 0],
          [4.4, 4.6, 1.4],
          [4, 1.4, 0],
        ],
        [2.3, 1.6],
        PAIR,
      ),
      ball('leg', gray, [4.1, 0.9, 1.4], [1.7, 1, 2.4], PAIR),
      limb(
        'arm',
        black,
        [
          [5.6, 16.4, 0],
          [9, 12, 0.4],
          [8.6, 6, 2],
        ],
        [2.1, 1.9],
        PAIR,
      ),
      limb(
        'arm',
        green,
        [
          [9, 11.4, 0.4],
          [8.9, 9.4, 1],
        ],
        [2.3, 2.2],
        PAIR,
      ),
      ball('arm', gray, [8.5, 4.6, 2.4], [2, 1.9, 2], PAIR),
      ball('head', black, head.center, head.radii),
      ball('head', face, [0, 20.4, 4.4], [2.8, 2.4, 2.4]),
      limb(
        'head',
        black,
        [
          [3, 23, 1],
          [6.4, 26.6, -1.4],
        ],
        [1.9, 0.6],
        PAIR,
      ),
      limb(
        'head',
        black,
        [
          [0, 24, 1],
          [0, 26.6, -2.6],
        ],
        [2, 0.7],
      ),
      eyes(head, [0.46, 0.22, 1], ['kr', 'kr']),
      mark(head, [0, -0.44, 1], ['wkkw']),
      limb(
        'tail',
        green,
        [
          [0, 7, -3],
          [0, 5, -7],
          [0, 10, -10],
        ],
        [0.9, 0.6],
      ),
      ball('body', gray, [0, 15, -3.4], [3.4, 3, 1.8]),
    ].flat(),
  };
}

function mrRime() {
  const [navy, blue, skin, white] = ['#3d48b4', '#6f8ae4', '#fbdbce', '#f0f4ff'];
  const head = { center: [0, 17.2, 1], radii: [3.9, 3.7, 3.5] };
  return {
    parts: [
      ball('body', navy, [0, 9.4, 0], [5.2, 5.4, 4.4]),
      ball('body', white, [0, 9.6, 1.8], [3.2, 3.8, 3]),
      ball('body', '#f2829c', [0, 7.8, 4.2], [1.5, 1.6, 0.9]),
      limb(
        'leg',
        '#2d3973',
        [
          [2, 5, 0],
          [2.4, 1.6, 0.2],
        ],
        [1.4, 1.2],
        PAIR,
      ),
      ball('leg', blue, [2.8, 0.9, 1.4], [1.9, 1, 2.6], PAIR),
      limb(
        'arm',
        navy,
        [
          [4.8, 12.4, 0],
          [7.8, 9.8, 1],
        ],
        [1.6, 1.5],
        PAIR,
      ),
      ball('arm', blue, [8.4, 9, 1.4], [1.7, 1.7, 1.7], PAIR),
      limb(
        'arm',
        '#e0eafa',
        [
          [9.4, 9, 2],
          [9.4, 0.8, 3.6],
        ],
        [0.7, 0.7],
      ),
      ball('head', skin, head.center, head.radii),
      ball('head', navy, [0, 21, -0.4], [6, 1, 4]),
      ball('head', navy, [0, 23, -0.4], [3.6, 2.6, 3.2]),
      limb(
        'head',
        navy,
        [
          [3.4, 22, -0.8],
          [7.4, 24.4, -1],
          [8.4, 21.4, -1],
        ],
        [1.6, 0.8],
        PAIR,
      ),
      eyes(head, [0.46, 0.14, 1], ['yk', 'yk']),
      mark(head, [0, -0.4, 1], ['kkkkk', 'k...k']),
    ].flat(),
  };
}

export const PRIMATES = {
  514: simisear,
  516: simipour,
  538: throh,
  735: gumshoos,
  765: oranguru,
  866: mrRime,
  893: zarude,
};
