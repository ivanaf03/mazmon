export const SOUND_EVENTS = Object.freeze({
  hit: 'hit',
  strongHit: 'strongHit',
  hurt: 'hurt',
  door: 'door',
  switch: 'switch',
  move: 'move',
  select: 'select',
  toggle: 'toggle',
  open: 'open',
  back: 'back',
  bossWarning: 'bossWarning',
  victory: 'victory',
  defeat: 'defeat',
  levelUp: 'levelUp',
  itemFound: 'itemFound',
  revived: 'revived',
  evolutionStart: 'evolutionStart',
  evolutionPulse: 'evolutionPulse',
  evolutionDone: 'evolutionDone',
});

export const MUSIC_TRACKS = Object.freeze({
  menu: 'menu',
  champion: 'champion',
  duel: 'duel',
  finale: 'finale',
});

export const BOSS_TRACKS = Object.freeze(['bossCharge', 'bossTitan', 'bossStorm']);

export const CAPSULE_SOUNDS = Object.freeze({
  coin: 'capsule.coin',
  crank: 'capsule.crank',
  gears: 'capsule.gears',
  rolling: 'capsule.rolling',
  pulse: 'capsule.pulse',
  open: 'capsule.open',
});

export const shapeSound = (shape) => `shape.${shape}`;
export const allySound = (rarity) => `ally.${rarity}`;
export const capsuleMelody = (rarity) => `capsule.melody.${rarity}`;

export function requiredSounds({ shapes, rarities }) {
  return [
    ...Object.values(SOUND_EVENTS),
    ...Object.values(CAPSULE_SOUNDS),
    ...shapes.map(shapeSound),
    ...rarities.map(allySound),
    ...rarities.map(capsuleMelody),
  ];
}
