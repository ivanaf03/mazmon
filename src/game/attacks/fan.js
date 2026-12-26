import Phaser from 'phaser';

const FULL_CIRCLE = 360;

export function fanAngles(baseAngle, { count, spreadDegrees }) {
  if (count === 1) return [baseAngle];
  const spread = Phaser.Math.DegToRad(spreadDegrees);
  const gaps = spreadDegrees === FULL_CIRCLE ? count : count - 1;
  return Array.from(
    { length: count },
    (unused, index) => baseAngle - spread / 2 + (spread * index) / gaps,
  );
}
