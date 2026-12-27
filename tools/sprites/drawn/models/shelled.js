import { ball, box, eyes, limb, mark } from '../parts.js';

const PAIR = { both: true };

function crustle() {
  const [orange, rock, sand, dark] = ['#f26f36', '#b1946f', '#e5b765', '#81654e'];
  const head = { center: [0, 5.6, 7], radii: [3, 2.6, 2.6] };
  return {
    parts: [
      ball('body', orange, [0, 5, 1], [5, 3, 6]),
      box('body', rock, [0, 9.6, -1.6], [6.6, 2.2, 5.8]),
      box('body', sand, [0, 12.6, -1.6], [7.4, 1.4, 6.6]),
      box('body', dark, [0, 14.6, -1.6], [7, 0.8, 6.2]),
      box('body', rock, [0, 16.8, -1.6], [7.8, 1.6, 7]),
      box('body', sand, [0, 19, -1.6], [6.8, 0.8, 6]),
      limb(
        'leg',
        orange,
        [
          [4.4, 4.6, 4],
          [8, 5.4, 6],
          [8.6, 0.8, 7.4],
        ],
        [1.4, 0.8],
        PAIR,
      ),
      limb(
        'hind',
        orange,
        [
          [4.6, 4.4, -1],
          [9, 5, -1.6],
          [9.6, 0.8, -2],
        ],
        [1.3, 0.7],
        PAIR,
      ),
      limb(
        'arm',
        orange,
        [
          [3, 4.6, 6.6],
          [5, 3.6, 10],
        ],
        [1.2, 1.2],
        PAIR,
      ),
      ball('arm', orange, [5, 3.4, 11.4], [1.8, 1.7, 2.4], PAIR),
      ball('head', orange, head.center, head.radii),
      limb(
        'head',
        orange,
        [
          [1.6, 7.4, 8],
          [2, 9.8, 9],
        ],
        [0.8, 0.8],
        PAIR,
      ),
      ball('head', '#fff5db', [2, 10, 9.3], [1.1, 1.2, 1.1], PAIR),
      eyes({ center: [2, 10, 9.3], radii: [0, 1.2, 1.1] }, [0.1, 0, 1], ['k', 'k']),
    ].flat(),
  };
}

function tirtouga() {
  const [blue, shell, pale, light] = ['#4982ce', '#3d5f92', '#b9d7ee', '#6fa5e4'];
  const head = { center: [0, 7.8, 8.4], radii: [3, 2.8, 3.5] };
  return {
    parts: [
      ball('body', shell, [0, 6, -0.6], [5.4, 4, 6], { paint: [[0, -0.12, 0.12, light]] }),
      ball('body', pale, [0, 3.8, 0], [4.8, 2.4, 5.6]),
      limb(
        'body',
        blue,
        [
          [0, 5.4, 4],
          [0, 7, 7],
        ],
        [2, 2],
      ),
      ball('leg', blue, [6.6, 3, 3.4], [3.8, 1, 2.2], { ...PAIR, turn: [0, 0.5, -0.4] }),
      ball('hind', blue, [5, 2.2, -4.6], [2.6, 0.9, 1.6], { ...PAIR, turn: [0, -0.5, -0.3] }),
      ball('head', blue, head.center, head.radii),
      ball('head', shell, [0, 9.6, 7.6], [2.4, 1.5, 3]),
      limb(
        'head',
        shell,
        [
          [0, 7.2, 11.2],
          [0, 6, 12.6],
        ],
        [1.2, 0.6],
      ),
      eyes(head, [0.85, 0.16, 0.9], ['wk', 'wk']),
      limb(
        'tail',
        blue,
        [
          [0, 4.4, -6],
          [0, 3.8, -9],
        ],
        [1.2, 0.5],
      ),
    ].flat(),
  };
}

function carracosta() {
  const [blue, shell, pale, light] = ['#3f78cb', '#354c80', '#a6c7e8', '#6093dd'];
  const head = { center: [0, 18.6, 4.4], radii: [3.9, 3.6, 4] };
  return {
    parts: [
      ball('body', blue, [0, 10.4, 0.6], [5.6, 6.8, 4.4]),
      ball('body', pale, [0, 9.8, 2.4], [4, 5.6, 3.4], { paint: [[1, -0.1, 0.06, light]] }),
      ball('body', shell, [0, 11.8, -2.6], [6.8, 7, 4.2], { paint: [[0, -0.1, 0.1, light]] }),
      limb(
        'leg',
        blue,
        [
          [3.4, 5, 0.4],
          [4, 1.8, 0.6],
        ],
        [2.4, 2],
        PAIR,
      ),
      ball('leg', shell, [4.1, 0.9, 2], [2, 1, 2.4], PAIR),
      limb(
        'arm',
        blue,
        [
          [5.4, 14, 0.6],
          [9, 10.6, 1.4],
        ],
        [2.2, 2],
        PAIR,
      ),
      ball('arm', shell, [10.4, 7.4, 2], [1.5, 4.2, 2.6], { ...PAIR, turn: [0, 0, 0.3] }),
      ball('head', blue, head.center, head.radii),
      ball('head', shell, [0, 20.8, 3.6], [3.7, 2.3, 4]),
      limb(
        'head',
        shell,
        [
          [0, 18.4, 8],
          [0, 16, 9.4],
        ],
        [1.6, 0.6],
      ),
      eyes(head, [0.72, 0.06, 1], ['wk']),
      limb(
        'tail',
        blue,
        [
          [0, 4, -4.4],
          [0, 2.6, -8],
        ],
        [1.6, 0.6],
      ),
    ].flat(),
  };
}

function shelmet() {
  const [shell, pink, dark, lip] = ['#b6b3b9', '#f47497', '#7a7688', '#ffb5c3'];
  const mouth = { center: [0, 6.6, 3.6], radii: [2.9, 2.7, 2.6] };
  return {
    parts: [
      ball('body', pink, [0, 3, 0], [3.8, 2.8, 3.8]),
      ball('body', shell, [0, 8, -0.8], [5.2, 5.4, 4.8], { paint: [[1, 0.3, 0.42, dark]] }),
      ball('head', pink, mouth.center, mouth.radii),
      ball('head', shell, [0, 10.4, 2.6], [3.8, 1.9, 3.4]),
      ball('head', lip, [0, 4.8, 5.4], [2, 0.9, 1.4]),
      limb(
        'body',
        shell,
        [
          [0, 12.6, -1.6],
          [0, 15.4, -3.8],
        ],
        [2, 0.8],
      ),
      eyes(mouth, [0.62, 0.5, 1], ['yk']),
      mark(mouth, [0, -0.1, 1], ['mm']),
      ball('leg', pink, [2.4, 0.9, 1.6], [1.6, 0.9, 2], PAIR),
    ].flat(),
  };
}

function coalossal() {
  const [coal, dark, ember, glow] = ['#615866', '#433d4e', '#ff5e31', '#ffb44b'];
  const head = { center: [0, 21, 5.6], radii: [3.9, 3.8, 3.4] };
  return {
    parts: [
      ball('body', coal, [0, 13, 0], [8.4, 8.4, 6.4]),
      ball('body', dark, [0, 11, 3], [5.4, 5.4, 4.4]),
      ball('body', ember, [0, 11.4, 5.4], [2.4, 2.6, 2.2]),
      limb(
        'leg',
        coal,
        [
          [4.4, 6, 0],
          [5, 2.2, 0.2],
        ],
        [3.2, 3],
        PAIR,
      ),
      ball('leg', dark, [5, 1.2, 1.4], [3, 1.4, 3.2], PAIR),
      limb(
        'arm',
        coal,
        [
          [8, 17, 0.4],
          [11.8, 12.4, 1.4],
          [11.4, 7.4, 3],
        ],
        [3.2, 2.9],
        PAIR,
      ),
      ball('arm', dark, [11.4, 6, 3.4], [3, 2.7, 3], PAIR),
      ball('body', ember, [0, 21, -2], [7, 3.4, 4.6], {
        paint: [
          [0, -0.55, -0.3, glow],
          [0, 0.1, 0.35, glow],
          [0, -0.12, -0.02, dark],
          [0, 0.6, 0.72, dark],
        ],
      }),
      ball('body', dark, [4.6, 22.6, -2.4], [2.4, 2.2, 2.4], PAIR),
      ball('head', coal, head.center, head.radii),
      ball('head', ember, [0, 24.6, 4.4], [3.4, 1.6, 2.8]),
      eyes(head, [0.52, 0.26, 1], ['yo']),
      mark(head, [0, -0.44, 1], ['oyyo']),
    ].flat(),
  };
}

function klawf() {
  const [cream, orange, green, white] = ['#f7d3a8', '#f06e49', '#658d42', '#fdfaf2'];
  const face = { center: [0, 7.4, 3], radii: [6.4, 4.2, 4] };
  const eye = { center: [4, 13.2, 3.4], radii: [1.7, 1.8, 1.6] };
  return {
    parts: [
      ball('body', cream, face.center, face.radii),
      ball('body', orange, [0, 8, -0.4], [7, 4.4, 4.2]),
      ball('body', green, [0, 11, 0.4], [5.6, 1.9, 3.4]),
      limb(
        'leg',
        orange,
        [
          [5, 5, 2.4],
          [8.4, 5, 3.4],
          [9, 0.8, 4.4],
        ],
        [1.4, 0.8],
        PAIR,
      ),
      limb(
        'hind',
        orange,
        [
          [5, 5, -1.4],
          [8.6, 5, -2.8],
          [9.2, 0.8, -3.6],
        ],
        [1.4, 0.8],
        PAIR,
      ),
      limb(
        'arm',
        orange,
        [
          [5.6, 7, 4],
          [9.4, 7, 7],
        ],
        [1.5, 1.4],
        PAIR,
      ),
      ball('arm', green, [10, 8.4, 8.4], [2.6, 2.4, 2.8], PAIR),
      ball('arm', orange, [9.6, 6.2, 9.4], [1.9, 1.2, 2.4], PAIR),
      limb(
        'body',
        orange,
        [
          [4, 10.6, 3],
          [4, 12.4, 3.2],
        ],
        [0.9, 0.9],
        PAIR,
      ),
      ball('body', white, eye.center, eye.radii, PAIR),
      eyes({ center: eye.center, radii: [0, 1.8, 1.6] }, [0.1, 0, 1], ['rk', 'rk'], {
        group: 'body',
      }),
      mark(face, [0, -0.1, 1], ['m.mm.m', '.m..m.'], { group: 'body' }),
      mark(face, [0.9, 0.1, 1], ['oo', 'oo'], { group: 'body', both: true }),
    ].flat(),
  };
}

function woChien() {
  const [bark, leaf, tablet, moss] = ['#a37b4e', '#829f49', '#d7ae6e', '#527541'];
  const head = { center: [0, 9.4, 8.6], radii: [3.5, 3.3, 3.4] };
  return {
    parts: [
      ball('body', bark, [0, 4.4, 0], [5, 3.6, 9]),
      box('body', tablet, [0, 9.4, -1], [6, 5, 0.9], { turn: [-0.25, 0, 0] }),
      box('body', bark, [0, 11, -3.4], [6.6, 5.4, 0.9], { turn: [-0.3, 0, 0] }),
      box('body', tablet, [0, 11.6, -5.8], [6, 5.8, 0.9], { turn: [-0.35, 0, 0] }),
      ball('body', moss, [0, 6.4, 4.4], [4.6, 3.4, 4]),
      ball('head', leaf, head.center, head.radii),
      ball('head', moss, [2.6, 7.2, 9], [1.7, 2.6, 2], PAIR),
      ball('head', leaf, [0, 12.4, 8], [2.4, 1.6, 2.4]),
      limb(
        'head',
        tablet,
        [
          [2, 12, 7.6],
          [4.6, 16, 7],
          [4, 20, 7.4],
        ],
        [0.9, 0.5],
        PAIR,
      ),
      limb(
        'head',
        tablet,
        [
          [4.6, 16, 7],
          [7.4, 18.4, 6.4],
        ],
        [0.8, 0.5],
        PAIR,
      ),
      eyes(head, [0.55, 0.12, 1], ['kg', 'kg']),
      ball('leg', bark, [4.4, 1.2, 4.4], [2, 1.2, 2.4], PAIR),
      limb(
        'tail',
        bark,
        [
          [0, 3.6, -8],
          [0, 2, -12.4],
        ],
        [2.4, 0.8],
      ),
    ].flat(),
  };
}

export const SHELLED = {
  558: crustle,
  564: tirtouga,
  565: carracosta,
  616: shelmet,
  839: coalossal,
  950: klawf,
  1001: woChien,
};
