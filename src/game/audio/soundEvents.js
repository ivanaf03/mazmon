export const SOUND_EVENTS = Object.freeze({
  hit: 'hit',
  strongHit: 'strongHit',
  hurt: 'hurt',
  door: 'door',
  switch: 'switch',
  bossWarning: 'bossWarning',
  victory: 'victory',
  defeat: 'defeat',
});

export const MUSIC_TRACKS = Object.freeze({ menu: 'menu', boss: 'boss' });

export const shapeSound = (shape) => `shape.${shape}`;
export const allySound = (rarity) => `ally.${rarity}`;

export function requiredSounds({ shapes, rarities }) {
  return [...Object.values(SOUND_EVENTS), ...shapes.map(shapeSound), ...rarities.map(allySound)];
}
