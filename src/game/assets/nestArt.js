export const NEST_ART_FOLDER = 'assets/nest/';
export const NEST_KEEPSAKES = Object.freeze(['eggs', 'jar', 'shell']);
export const STRAW_BED = 'straw';

export function nestKeyFor(name) {
  return `nest-${name}`;
}

export function queueNestArt(load) {
  [STRAW_BED, ...NEST_KEEPSAKES].forEach((name) =>
    load.image(nestKeyFor(name), `${NEST_ART_FOLDER}${name}.png`),
  );
}
