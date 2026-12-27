import { ball, eyes, limb, mark } from '../parts.js';

const PAIR = { both: true };

function amoonguss() {
  const [cream, red, white, pink] = ['#f5f0e9', '#e4405c', '#f9f7f5', '#ff9bbb'];
  const face = { center: [0, 7.6, 0], radii: [4.8, 6.6, 4.4] };
  return {
    parts: [
      ball('body', cream, face.center, face.radii),
      ball('body', white, [0, 17.6, -0.6], [9, 4.4, 7.6], {
        paint: [
          [0, -0.22, 0.22, red],
          [2, -0.14, 0.14, red],
        ],
      }),
      ball('body', '#b6a9a4', [0, 15.4, -0.6], [7.4, 1.4, 6]),
      limb(
        'arm',
        cream,
        [
          [3.8, 8.4, 0],
          [6.8, 7, 0.8],
        ],
        [1.2, 1.1],
        PAIR,
      ),
      ball('arm', red, [8.6, 7, 1.2], [3, 2.7, 3], PAIR),
      ball('arm', white, [9, 7, 3], [1.8, 1.7, 1.8], PAIR),
      ball('leg', cream, [2.2, 0.9, 1], [2, 1, 2.2], PAIR),
      ball('body', pink, [0, 6.4, 4], [1.7, 1.5, 0.9]),
      eyes(face, [0.55, 0.32, 1], ['kk', 'wk'], { group: 'body' }),
      mark(face, [0, -0.2, 1], ['mm'], { group: 'body' }),
    ].flat(),
  };
}

function frillish() {
  const [blue, pale, white, deep] = ['#82c3ee', '#bce7fc', '#f0f8ff', '#4e90d2'];
  const head = { center: [0, 14, 0], radii: [4.7, 4.6, 4.4] };
  return {
    hover: 2,
    parts: [
      ball('body', blue, [0, 8.4, 0], [3, 3, 2.8]),
      ball('body', white, [0, 9.8, 0], [4.4, 1.4, 4.2]),
      limb(
        'arm',
        blue,
        [
          [3, 8, 0.4],
          [6, 5.4, 0.8],
          [5.4, 1.6, 1],
        ],
        [1.3, 0.8],
        PAIR,
      ),
      limb(
        'leg',
        deep,
        [
          [1.4, 6.4, 1],
          [2, 1, 1.6],
        ],
        [1.2, 0.6],
        PAIR,
      ),
      limb(
        'hind',
        deep,
        [
          [1.4, 6.4, -1],
          [2, 1, -1.6],
        ],
        [1.2, 0.6],
        PAIR,
      ),
      ball('head', blue, head.center, head.radii),
      limb(
        'head',
        pale,
        [
          [0, 18, 0],
          [0, 21.4, 0],
        ],
        [2.2, 0.5],
      ),
      limb(
        'head',
        pale,
        [
          [2.4, 17, 1],
          [4.8, 19, 1],
        ],
        [1.8, 0.5],
        PAIR,
      ),
      eyes(head, [0.44, 0.22, 1], ['kk', 'wr', 'wr']),
      mark(head, [0, -0.2, 1], ['kk']),
    ].flat(),
  };
}

function shiinotic() {
  const [pink, white, green, spot] = ['#f9b6c9', '#fcfcf3', '#bfde81', '#fff0f2'];
  const head = { center: [0, 14, 1.4], radii: [3.6, 3.3, 3] };
  return {
    parts: [
      ball('body', white, [0, 7, 0], [2.2, 4.8, 2.1]),
      ball('body', white, [0, 2, 0], [3.2, 1.8, 3]),
      limb(
        'arm',
        white,
        [
          [1.9, 10, 0],
          [4.6, 7.4, 0.8],
          [5.6, 4.4, 1.6],
        ],
        [0.9, 1],
        PAIR,
      ),
      ball('leg', white, [1.6, 0.8, 1], [1.4, 0.8, 1.6], PAIR),
      ball('head', white, head.center, head.radii),
      ball('head', green, [0, 18.6, -0.6], [6.4, 1.5, 5]),
      ball('head', pink, [0, 20.6, -0.6], [7.4, 3.4, 5.8]),
      ball('head', spot, [3.6, 22.4, 1.8], [1.7, 1.4, 1.7], PAIR),
      ball('head', spot, [0, 23.4, -2.6], [1.7, 1.3, 1.7]),
      limb(
        'head',
        pink,
        [
          [6, 19.6, -0.6],
          [7.8, 16, -0.6],
        ],
        [1.4, 0.8],
        PAIR,
      ),
      eyes(head, [0.5, 0.04, 1], ['k', 'k']),
      mark(head, [0, -0.36, 1], ['kk']),
    ].flat(),
  };
}

function brambleghast() {
  const [straw, brown, dark, ember] = ['#dcae65', '#a6673a', '#422a48', '#ff703a'];
  const core = { center: [0, 10, 0], radii: [5.4, 5.4, 5.4] };
  const branches = [0, 1, 2, 3, 4, 5, 6, 7].map((index) => {
    const angle = (index * Math.PI) / 4;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const color = index % 2 === 0 ? straw : brown;
    const points = [
      [x * 2, 1.6, z * 2],
      [x * 7.4, 6.4, z * 7.4],
      [x * 7, 14, z * 7],
      [x * 4.4, 19.6 + (index % 3), z * 4.4],
    ];
    return limb('body', color, points, [1.3, 0.6]);
  });
  return {
    parts: [
      ball('body', dark, core.center, core.radii),
      ...branches,
      limb(
        'body',
        straw,
        [
          [-6, 12, 3.4],
          [0, 14.6, 6.4],
          [6, 12, 3.4],
        ],
        [0.8, 0.8],
      ),
      limb(
        'body',
        brown,
        [
          [-6, 6, 3.4],
          [0, 4.4, 6.4],
          [6, 6, 3.4],
        ],
        [0.8, 0.8],
      ),
      ball('body', ember, [2.6, 10, 5], [1.5, 1.3, 1], PAIR),
      eyes({ center: [2.6, 10, 5], radii: [0, 1.3, 1.6] }, [0.1, 0, 1], ['yk'], { group: 'body' }),
      ball('leg', brown, [2.4, 0.9, 1], [1.7, 0.9, 1.7], PAIR),
    ].flat(),
  };
}

function toedscruel() {
  const [cream, black, orange, gray] = ['#f8eac4', '#554c50', '#ff9d53', '#8b7a6e'];
  const face = { center: [0, 13.6, 0.6], radii: [4, 4.4, 3.8] };
  const tentacles = [0, 1, 2, 3, 4].map((index) => {
    const angle = ((index + 0.5) * Math.PI * 2) / 5;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const points = [
      [x * 4.4, 19, z * 4],
      [x * 6.4, 11, z * 6.4],
      [x * 5.6, 5, z * 5.6],
    ];
    return limb('body', cream, points, [0.9, 0.6]);
  });
  return {
    parts: [
      ball('body', cream, face.center, face.radii),
      limb(
        'leg',
        cream,
        [
          [1.6, 10.4, 0],
          [2.6, 5.4, 0.6],
          [2.4, 1, 0],
        ],
        [1.2, 0.9],
        PAIR,
      ),
      ball('leg', cream, [2.5, 0.6, 1], [1.1, 0.7, 1.7], PAIR),
      ...tentacles,
      ball('body', gray, [0, 20, -0.8], [7.4, 1.4, 5.6]),
      ball('body', black, [0, 22, -0.8], [8, 4, 6.4]),
      ball('body', orange, [4.4, 23, 2.8], [2.2, 1.9, 2], PAIR),
      ball('body', orange, [0, 25.2, -1], [2.2, 1.2, 2.2]),
      ball('body', orange, [3.6, 23.4, -4.4], [2, 1.8, 2], PAIR),
      eyes(face, [0.5, 0, 1], ['kk', 'wk'], { group: 'body' }),
      mark(face, [0, -0.45, 1], ['kkk'], { group: 'body' }),
    ].flat(),
  };
}

function rabsca() {
  const [teal, orb, pink, white] = ['#4da9c6', '#8bc7ea', '#f56193', '#f1f1fe'];
  const face = { center: [0, 7.6, 3], radii: [3.8, 3.3, 3] };
  return {
    hover: 3,
    parts: [
      ball('body', teal, [0, 7, -0.4], [4.4, 3.9, 4]),
      ball('head', teal, face.center, face.radii),
      ball('head', pink, [0, 10.6, 3.4], [1.6, 0.9, 1.2]),
      ball('body', orb, [0, 17.6, -2], [5.6, 5.6, 5.6], {
        paint: [
          [1, -0.12, 0.12, '#d9f2fd'],
          [0, -0.1, 0.1, '#d9f2fd'],
        ],
      }),
      limb(
        'wing',
        white,
        [
          [3, 9, 0],
          [7, 11, 0],
          [8, 16, -0.4],
        ],
        [1.1, 0.7],
        PAIR,
      ),
      limb(
        'arm',
        white,
        [
          [3, 6, 1],
          [6.4, 4.4, 2],
          [6, 1, 2.4],
        ],
        [0.9, 0.6],
        PAIR,
      ),
      limb(
        'hind',
        teal,
        [
          [2.4, 5, -1],
          [4, 1.4, -2],
        ],
        [0.9, 0.6],
        PAIR,
      ),
      eyes(face, [0.55, 0.1, 1], ['kk', 'wk']),
      mark(face, [0, -0.36, 1], ['pp']),
    ].flat(),
  };
}

function bruteBonnet() {
  const [cream, red, white, leaf] = ['#e7dfcd', '#e84440', '#f7f7f0', '#5fa34e'];
  const face = { center: [0, 9.4, 1], radii: [5.4, 6, 5] };
  const fringe = [0, 1, 2, 3, 4, 5, 6].map((index) => {
    const angle = ((index + 2) * Math.PI) / 5;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const color = index % 2 === 0 ? leaf : red;
    return limb(
      'body',
      color,
      [
        [x * 7.8, 17.6, z * 6.4 - 0.8],
        [x * 8.4, 13.6, z * 6.8 - 0.8],
      ],
      [1.8, 0.4],
    );
  });
  return {
    parts: [
      ball('body', cream, face.center, face.radii),
      ball('body', white, [0, 20.8, -0.8], [10, 4.8, 7.6], {
        paint: [
          [0, -0.2, 0.2, red],
          [2, -0.12, 0.12, red],
        ],
      }),
      ball('body', '#8f4a33', [0, 17.8, -0.8], [8.8, 1.5, 6.4]),
      ...fringe,
      limb(
        'arm',
        cream,
        [
          [4.6, 10, 0.4],
          [8.4, 8, 1.4],
        ],
        [1.6, 1.5],
        PAIR,
      ),
      ball('arm', red, [10.6, 7, 2], [3.4, 3.2, 3.4], PAIR),
      ball('arm', white, [11, 7, 4], [2, 1.9, 1.9], PAIR),
      limb(
        'leg',
        cream,
        [
          [2.8, 5, 0.4],
          [3.4, 1.6, 0.4],
        ],
        [2, 1.9],
        PAIR,
      ),
      ball('leg', leaf, [3.5, 0.9, 1.6], [2.1, 1, 2.4], PAIR),
      eyes(face, [0.5, 0.24, 1], ['kkk', 'rrk'], { group: 'body' }),
      mark(face, [0, -0.2, 1], ['mmmmm', 'mwmwm'], { group: 'body' }),
    ].flat(),
  };
}

function hydraHead({ group, both, colors, at }) {
  const [blue, black, pink] = colors;
  const [x, y, z] = at;
  const skull = { center: [x, y, z], radii: [2.7, 2.6, 3.4] };
  return [
    ball(group, black, [x, y, z - 1.6], [3.1, 3.1, 2.4], { both }),
    ball(group, blue, skull.center, skull.radii, { both }),
    ball(group, pink, [x, y + 2.6, z - 2.6], [3.2, 3, 0.9], { both }),
  ].flat();
}

function ironJugulis() {
  const colors = ['#5c81cc', '#3c3c53', '#ff64ae'];
  const [blue, black, pink] = colors;
  const center = { center: [0, 21, 8], radii: [2.9, 2.8, 3.6] };
  return {
    hover: 4,
    parts: [
      ball('body', black, [0, 11, 0], [4.4, 5.6, 4]),
      ball('body', blue, [0, 10.4, 1.8], [2.8, 4, 2.9]),
      limb(
        'body',
        black,
        [
          [0, 15, 1.4],
          [0, 19, 5.4],
        ],
        [2.4, 2],
      ),
      ball('head', blue, center.center, center.radii),
      ball('head', black, [0, 21, 6], [3.4, 3.4, 2.4]),
      limb(
        'head',
        pink,
        [
          [0, 23.4, 5.4],
          [0, 27.6, 3.4],
        ],
        [1.4, 0.5],
      ),
      limb(
        'head',
        pink,
        [
          [2, 22.8, 5],
          [5, 26, 3.4],
        ],
        [1.4, 0.5],
        PAIR,
      ),
      limb(
        'head',
        pink,
        [
          [2.8, 21, 5],
          [6, 21.4, 3.4],
        ],
        [1.4, 0.5],
        PAIR,
      ),
      eyes(center, [0.72, 0.3, 1], ['kr']),
      limb(
        'arm',
        black,
        [
          [4, 14, 1],
          [8.4, 14.6, 4],
        ],
        [1.9, 1.7],
        PAIR,
      ),
      hydraHead({ group: 'arm', both: true, colors, at: [9, 14.4, 6.4] }),
      eyes({ center: [9, 14.4, 6.4], radii: [2.7, 2.6, 3.4] }, [0.5, 0.4, 1], ['r'], {
        group: 'arm',
      }),
      limb(
        'wing',
        black,
        [
          [2.6, 14, -3],
          [8, 21, -5.4],
          [12, 19, -6],
        ],
        [1.2, 0.6],
        PAIR,
      ),
      limb(
        'wing',
        pink,
        [
          [6, 18.4, -5],
          [10, 15, -5.6],
        ],
        [1, 0.5],
        PAIR,
      ),
      limb(
        'leg',
        black,
        [
          [2, 6.6, 0],
          [2.6, 2.6, 0.6],
        ],
        [1.8, 1.1],
        PAIR,
      ),
      limb(
        'tail',
        black,
        [
          [0, 8, -3],
          [0, 5.4, -7],
          [0, 7, -10.4],
        ],
        [2, 0.8],
      ),
      ball('tail', pink, [0, 7.8, -11], [1.7, 1.9, 1.4]),
    ].flat(),
  };
}

export const ODDITIES = {
  591: amoonguss,
  592: frillish,
  756: shiinotic,
  947: brambleghast,
  949: toedscruel,
  954: rabsca,
  986: bruteBonnet,
  993: ironJugulis,
};
