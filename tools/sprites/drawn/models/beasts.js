import { ball, eyes, limb, mark } from '../parts.js';

const PAIR = { both: true };
const ZEBRA = '#454557';
const WHITE = '#f5f5fa';

function walkingLegs(color, foot, { width, height, front, back, thickness }) {
  const legAt = (group, z) => [
    limb(
      group,
      color,
      [
        [width, height, z],
        [width, 1.4, z],
      ],
      [thickness, thickness * 0.8],
      PAIR,
    ),
    ball(group, foot, [width, 0.8, z + 0.5], [thickness, 0.9, thickness * 1.2], PAIR),
  ];
  return [...legAt('leg', front), ...legAt('hind', back)].flat();
}

function blitzle() {
  const head = { center: [0, 14.6, 5.4], radii: [2.9, 3, 3.6] };
  return {
    parts: [
      ball('body', ZEBRA, [0, 8, 0], [3, 3, 5], {
        paint: [
          [2, -0.62, -0.4, WHITE],
          [2, 0.02, 0.24, WHITE],
        ],
      }),
      walkingLegs(ZEBRA, WHITE, { width: 1.8, height: 6.4, front: 3, back: -3, thickness: 1.2 }),
      limb(
        'body',
        ZEBRA,
        [
          [0, 9.6, 3],
          [0, 13, 4.6],
        ],
        [2, 1.9],
      ),
      ball('head', ZEBRA, head.center, head.radii),
      ball('head', ZEBRA, [0, 13.4, 8], [1.8, 1.6, 1.8]),
      ball('head', ZEBRA, [2.4, 17.6, 3.6], [1, 2, 0.8], PAIR),
      limb(
        'head',
        WHITE,
        [
          [0, 17.4, 6.2],
          [0, 20.4, 5],
          [0, 21, 1.8],
        ],
        [1.3, 0.7],
      ),
      limb(
        'head',
        WHITE,
        [
          [0, 16, 2.4],
          [0, 12.6, 0.8],
        ],
        [1.3, 0.8],
      ),
      eyes(head, [0.85, 0.15, 0.8], ['by', 'bk']),
      limb(
        'tail',
        ZEBRA,
        [
          [0, 9.4, -4.6],
          [0, 9.8, -7],
        ],
        [0.8, 0.8],
      ),
      ball('tail', WHITE, [0, 10.4, -8.2], [1, 1.5, 1.3]),
    ].flat(),
  };
}

function zebstrika() {
  const head = { center: [0, 21, 8], radii: [2.6, 2.9, 3.7] };
  return {
    parts: [
      ball('body', ZEBRA, [0, 12, 0], [3.8, 4, 7], {
        paint: [
          [2, -0.7, -0.52, WHITE],
          [2, -0.2, -0.02, WHITE],
          [2, 0.32, 0.5, WHITE],
        ],
      }),
      walkingLegs(ZEBRA, WHITE, { width: 2.3, height: 10, front: 4.4, back: -4.4, thickness: 1.4 }),
      limb(
        'body',
        ZEBRA,
        [
          [0, 14, 4.6],
          [0, 19, 7],
        ],
        [2.8, 2.2],
      ),
      ball('head', ZEBRA, head.center, head.radii),
      ball('head', ZEBRA, [0, 19.4, 11], [1.7, 1.7, 2]),
      limb(
        'head',
        WHITE,
        [
          [1, 23.4, 6.6],
          [2.4, 28.4, 5.4],
        ],
        [1.2, 0.4],
        PAIR,
      ),
      limb(
        'head',
        WHITE,
        [
          [0, 23.4, 5.4],
          [0, 25.6, 2.4],
        ],
        [1.4, 0.4],
      ),
      limb(
        'body',
        WHITE,
        [
          [0, 20.4, 4.4],
          [0, 21.4, 1],
        ],
        [1.4, 0.4],
      ),
      limb(
        'body',
        WHITE,
        [
          [0, 17.4, 2.6],
          [0, 18, -0.8],
        ],
        [1.4, 0.4],
      ),
      eyes(head, [0.88, 0.2, 0.75], ['yb']),
      limb(
        'tail',
        ZEBRA,
        [
          [0, 14, -6.4],
          [0, 16, -9],
        ],
        [0.9, 0.8],
      ),
      limb(
        'tail',
        WHITE,
        [
          [0, 16.6, -9.4],
          [0, 20, -11.4],
        ],
        [1.4, 0.4],
      ),
    ].flat(),
  };
}

function bouffalant() {
  const [brown, afro, horn, gold] = ['#c0712c', '#674a39', '#f0d79e', '#f0b849'];
  const face = { center: [0, 9.6, 9.4], radii: [2.7, 2.7, 2.4] };
  return {
    parts: [
      ball('body', brown, [0, 9.6, -1], [5.4, 5.6, 7.4]),
      ball('body', afro, [0, 12, 2.4], [5.6, 5.2, 4.6]),
      walkingLegs(brown, '#4b3933', {
        width: 3.2,
        height: 6.4,
        front: 4,
        back: -5,
        thickness: 1.9,
      }),
      ball('head', afro, [0, 14.4, 6.8], [5.6, 5.2, 4.6]),
      ball('head', '#9d7d6e', face.center, face.radii),
      limb(
        'head',
        horn,
        [
          [4.4, 14, 6.8],
          [8, 14, 7.4],
          [8.8, 17.4, 8],
        ],
        [1.8, 0.6],
        PAIR,
      ),
      limb(
        'head',
        gold,
        [
          [8, 14, 7.4],
          [8, 14.4, 7.4],
        ],
        [1.6, 1.6],
        PAIR,
      ),
      eyes(face, [0.72, 0.62, 0.9], ['ky']),
      mark(face, [0, -0.1, 1], ['k.k']),
      limb(
        'tail',
        brown,
        [
          [0, 11, -8],
          [0, 7.4, -10],
        ],
        [0.8, 0.6],
      ),
      ball('tail', afro, [0, 6, -10.2], [1.2, 1.7, 1.2]),
    ].flat(),
  };
}

function maschiff() {
  const [red, dark, yellow, cream] = ['#d5655c', '#673950', '#ffbe4b', '#fbe9d7'];
  const head = { center: [0, 9.4, 4.4], radii: [4.9, 4.2, 4.2] };
  return {
    parts: [
      ball('body', red, [0, 6, -1], [3.7, 3.6, 4.8]),
      walkingLegs(red, dark, { width: 2.5, height: 4, front: 2.4, back: -3.4, thickness: 1.5 }),
      ball('head', red, head.center, head.radii),
      ball('head', dark, [0, 7.8, 7], [3.7, 2.6, 2.4]),
      ball('head', yellow, [4, 13, 3], [1.4, 2.2, 1], { ...PAIR, turn: [0, 0, -0.5] }),
      ball('head', yellow, [0, 13.2, 5.4], [1.2, 1, 1.8]),
      mark({ center: [0, 7.8, 7], radii: [3.7, 2.6, 2.4] }, [0, 0.5, 1], ['oo']),
      mark({ center: [0, 7.8, 7], radii: [3.7, 2.6, 2.4] }, [0, -0.25, 1], ['wkkkw']),
      eyes(head, [0.56, 0.32, 1], ['wk']),
      limb(
        'tail',
        cream,
        [
          [0, 8, -5.4],
          [0, 10.4, -6.6],
        ],
        [1, 0.6],
      ),
    ].flat(),
  };
}

function mabosstiff() {
  const [gray, dark, silver, gold] = ['#837672', '#4c4348', '#e1e1e8', '#ffb742'];
  const head = { center: [0, 14.6, 7], radii: [4.8, 4.5, 4.4] };
  return {
    parts: [
      ball('body', gray, [0, 9.4, -1], [5, 5, 7]),
      ball('body', dark, [0, 10.6, 3], [5.4, 5.2, 4]),
      walkingLegs(gray, dark, { width: 3.2, height: 6.4, front: 4, back: -5, thickness: 2 }),
      ball('head', gray, head.center, head.radii),
      ball('head', dark, [0, 11.8, 9], [3.9, 3.4, 2.9]),
      ball('head', dark, [4.6, 14, 6], [1.3, 3.4, 1.7], PAIR),
      ball('head', silver, [2.2, 18.4, 7.4], [1.9, 1, 3], { ...PAIR, turn: [0, 0.3, -0.3] }),
      mark({ center: [0, 11.8, 9], radii: [3.9, 3.4, 2.9] }, [0, 0.55, 1], ['oo']),
      eyes(head, [0.55, 0.26, 1], ['ky']),
      limb(
        'tail',
        gold,
        [
          [0, 11.4, -7.4],
          [0, 14, -9.6],
        ],
        [1.1, 0.6],
      ),
    ].flat(),
  };
}

function shroodle() {
  const [gray, white, teal, purple] = ['#61616e', '#f6f6f9', '#8bead0', '#946ec2'];
  const head = { center: [0, 6.4, 3.4], radii: [3.7, 3.4, 3.7] };
  return {
    parts: [
      ball('body', gray, [0, 4.8, -1.6], [3.5, 3.4, 4]),
      walkingLegs(gray, white, { width: 2, height: 2.8, front: 1.4, back: -3.2, thickness: 1 }),
      ball('head', gray, head.center, head.radii),
      ball('head', teal, [2.4, 7, 3.8], [1.9, 2, 2.2], PAIR),
      ball('head', gray, [0, 5.4, 7], [1.5, 1.4, 2]),
      ball('head', purple, [0, 5.8, 8.8], [0.8, 0.8, 0.8]),
      limb(
        'head',
        white,
        [
          [0, 10, 2],
          [0, 12.4, 1.6],
        ],
        [1.3, 0.6],
      ),
      eyes(head, [0.5, 0.42, 1], ['wk', 'wk']),
      mark({ center: [0, 5.4, 7], radii: [1.5, 1.4, 2] }, [0, -0.5, 1], ['ww']),
      limb(
        'tail',
        gray,
        [
          [0, 4.4, -5.2],
          [0, 4, -8],
          [0, 6.6, -9.6],
        ],
        [0.8, 0.6],
      ),
    ].flat(),
  };
}

function chienPao() {
  const [white, ice, blue, dark] = ['#f2f7fd', '#bbdff9', '#4981df', '#3f567f'];
  const head = { center: [0, 16, 9], radii: [3.9, 3.4, 4.2] };
  return {
    parts: [
      ball('body', white, [0, 10.4, 0], [3.9, 3.8, 8]),
      ball('body', white, [0, 12.6, 5], [4, 3.8, 3.6]),
      walkingLegs(white, dark, { width: 2.7, height: 8.4, front: 5, back: -5.4, thickness: 1.5 }),
      ball('head', white, head.center, head.radii),
      ball('head', white, [0, 14.8, 12.4], [2.5, 1.9, 2]),
      ball('head', white, [3.4, 19, 6.6], [1.4, 1.8, 1], PAIR),
      limb(
        'head',
        ice,
        [
          [3.4, 16.4, 6],
          [6.4, 17.6, 3],
        ],
        [1.3, 0.4],
        PAIR,
      ),
      limb(
        'head',
        blue,
        [
          [1.8, 13.8, 13.2],
          [2, 6, 13.6],
        ],
        [1, 0.6],
        PAIR,
      ),
      eyes(head, [0.68, 0.3, 1], ['bb', 'bk']),
      mark(head, [0, 0, 1], ['kk']),
      limb(
        'tail',
        white,
        [
          [0, 12, -7.4],
          [0, 16, -11],
          [0, 21, -9.6],
        ],
        [1.7, 1.5],
      ),
      limb(
        'tail',
        ice,
        [
          [0, 21, -9.6],
          [0, 24, -7.4],
        ],
        [1.5, 0.5],
      ),
    ].flat(),
  };
}

function okidogi() {
  const [black, green, pink, belly] = ['#433d4e', '#60b038', '#e749af', '#94c85c'];
  const head = { center: [0, 25, 2.6], radii: [4.2, 3.9, 4] };
  return {
    parts: [
      ball('body', black, [0, 14, 0], [7, 7, 5]),
      ball('body', green, [0, 13.4, 2], [4.6, 5.8, 3.6]),
      ball('body', green, [0, 20, 1.4], [4.4, 2.4, 3.4]),
      limb(
        'leg',
        black,
        [
          [3.6, 8, 0],
          [4.4, 2.2, 0],
        ],
        [2.8, 2],
        PAIR,
      ),
      ball('leg', green, [4.5, 1, 1.6], [2.2, 1.2, 2.9], PAIR),
      limb(
        'arm',
        black,
        [
          [6.8, 18, 0],
          [10.4, 13.4, 0.6],
          [9.8, 8.6, 2.6],
        ],
        [3, 2.5],
        PAIR,
      ),
      ball('arm', green, [9.7, 7, 3], [2.5, 2.3, 2.5], PAIR),
      limb(
        'arm',
        pink,
        [
          [9.8, 10, 2],
          [9.8, 9.4, 2.2],
        ],
        [2.8, 2.8],
        PAIR,
      ),
      ball('head', black, head.center, head.radii),
      ball('head', green, [0, 23.4, 5.4], [2.6, 2, 2.6]),
      ball('head', belly, [0, 22.4, 5], [2.2, 1.4, 2.2]),
      limb(
        'head',
        black,
        [
          [2.8, 28, 1.6],
          [4, 31.6, 0.8],
        ],
        [1.7, 0.6],
        PAIR,
      ),
      ball('head', pink, [0, 24.6, 7.8], [0.9, 0.8, 0.8]),
      eyes(head, [0.5, 0.36, 1], ['pp', 'yk']),
      mark({ center: [0, 23.4, 5.4], radii: [2.6, 2, 2.6] }, [0, -0.35, 1], ['wkkw']),
      limb(
        'tail',
        black,
        [
          [0, 9, -4.4],
          [0, 10, -8],
          [0, 14, -9.4],
        ],
        [1.7, 1.1],
      ),
      limb(
        'body',
        pink,
        [
          [-4, 20.4, 3],
          [0, 18.6, 5],
          [4, 20.4, 3],
        ],
        [0.9, 0.9],
      ),
    ].flat(),
  };
}

function ironBoulder() {
  const [brown, orange, steel, dark] = ['#78564a', '#ffad42', '#c7cbd7', '#4e3d3d'];
  const head = { center: [0, 17.6, 9.4], radii: [3.6, 3.6, 4] };
  return {
    parts: [
      ball('body', brown, [0, 12, -0.6], [5, 5, 8]),
      ball('body', orange, [0, 15, 0], [3, 2.6, 6.6]),
      ball('body', steel, [0, 10.6, 5.4], [3.8, 3.8, 3]),
      walkingLegs(brown, steel, { width: 3.5, height: 9, front: 5, back: -5.4, thickness: 1.9 }),
      limb(
        'body',
        brown,
        [
          [0, 14, 5],
          [0, 17, 7.6],
        ],
        [3.4, 3],
      ),
      ball('head', brown, head.center, head.radii),
      ball('head', steel, [0, 16.4, 12], [2.3, 2.1, 2.2]),
      ball('head', orange, [0, 20, 10], [1.8, 1.6, 2.8]),
      limb(
        'head',
        orange,
        [
          [3, 19.4, 8],
          [6.4, 22.4, 9.4],
          [6, 25.6, 13],
        ],
        [1.5, 0.5],
        PAIR,
      ),
      limb(
        'head',
        dark,
        [
          [3.2, 16, 7.4],
          [6.2, 14.4, 8.6],
        ],
        [1.4, 0.6],
        PAIR,
      ),
      eyes(head, [0.66, 0.2, 1], ['kc']),
      limb(
        'tail',
        steel,
        [
          [0, 14, -8],
          [0, 15.4, -11],
        ],
        [1.4, 0.7],
      ),
    ].flat(),
  };
}

function ironCrown() {
  const [teal, gold, deep, white] = ['#5cd3e5', '#ffd858', '#2794c1', '#f0fcff'];
  const head = { center: [0, 21, 8.4], radii: [2.9, 2.9, 4.2] };
  return {
    parts: [
      ball('body', teal, [0, 12, -0.4], [4.2, 4.4, 7.4]),
      ball('body', deep, [0, 10.4, 0], [3.9, 3.4, 7]),
      walkingLegs(teal, gold, { width: 2.9, height: 9.4, front: 4.6, back: -5, thickness: 1.5 }),
      limb(
        'body',
        teal,
        [
          [0, 14, 4.8],
          [0, 19.4, 6.8],
        ],
        [3, 2.4],
      ),
      limb(
        'body',
        white,
        [
          [0, 13, 7],
          [0, 16.4, 8],
        ],
        [1.6, 1.3],
      ),
      ball('head', teal, head.center, head.radii),
      ball('head', white, [0, 19.6, 10.6], [2.1, 1.4, 2.4]),
      limb(
        'head',
        gold,
        [
          [1.6, 23.4, 8.4],
          [3, 26, 5.4],
          [3.8, 29.6, 3],
        ],
        [1.4, 0.7],
        PAIR,
      ),
      ball('head', gold, [0, 23.6, 10], [0.9, 0.8, 1.8]),
      eyes(head, [0.85, 0.2, 1], ['kc']),
      limb(
        'tail',
        teal,
        [
          [0, 14, -7],
          [0, 16, -10.4],
          [0, 13.4, -13],
        ],
        [1.4, 0.7],
      ),
      ball('body', gold, [0, 16, -1], [1.3, 1.1, 4]),
    ].flat(),
  };
}

export const BEASTS = {
  522: blitzle,
  523: zebstrika,
  626: bouffalant,
  942: maschiff,
  943: mabosstiff,
  944: shroodle,
  1002: chienPao,
  1014: okidogi,
  1022: ironBoulder,
  1023: ironCrown,
};
