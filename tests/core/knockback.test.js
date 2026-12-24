import { describe, expect, it } from 'vitest';
import { knockbackVelocity } from '../../src/core/combat/knockback.js';

describe('knockbackVelocity', () => {
  it('points away from the source', () => {
    expect(knockbackVelocity({ x: 0, y: 0 }, { x: 10, y: 0 }, 100)).toEqual({ x: 100, y: 0 });
  });

  it('has the requested speed on a diagonal', () => {
    const velocity = knockbackVelocity({ x: 0, y: 0 }, { x: 3, y: 4 }, 100);
    expect(Math.hypot(velocity.x, velocity.y)).toBeCloseTo(100);
  });

  it('points up when the target is above the source', () => {
    expect(knockbackVelocity({ x: 5, y: 5 }, { x: 5, y: 0 }, 50)).toEqual({ x: 0, y: -50 });
  });

  it('is zero when source and target share a position', () => {
    expect(knockbackVelocity({ x: 2, y: 2 }, { x: 2, y: 2 }, 100)).toEqual({ x: 0, y: 0 });
  });
});
