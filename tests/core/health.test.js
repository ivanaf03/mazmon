import { describe, expect, it } from 'vitest';
import {
  createHealth,
  isDead,
  isInvulnerable,
  takeDamage,
  takeHit,
} from '../../src/core/combat/health.js';

describe('health', () => {
  it('starts full and vulnerable', () => {
    expect(createHealth(5)).toEqual({ current: 5, max: 5, invulnerableUntil: 0 });
  });

  it('loses the damage taken', () => {
    expect(takeDamage(createHealth(5), 2).current).toBe(3);
  });

  it('never goes below zero', () => {
    expect(takeDamage(createHealth(2), 10).current).toBe(0);
  });

  it('keeps the maximum after damage', () => {
    expect(takeDamage(createHealth(5), 2).max).toBe(5);
  });

  it('does not mutate the health it receives', () => {
    const original = createHealth(5);
    takeDamage(original, 2);
    expect(original.current).toBe(5);
  });

  it('is dead only at zero', () => {
    expect(isDead(createHealth(1))).toBe(false);
    expect(isDead(takeDamage(createHealth(1), 1))).toBe(true);
  });
});

describe('takeHit', () => {
  it('lands on a vulnerable target and starts invulnerability', () => {
    const { health, landed } = takeHit(createHealth(5), 1, 1000, 500);
    expect(landed).toBe(true);
    expect(health.current).toBe(4);
    expect(health.invulnerableUntil).toBe(1500);
  });

  it('is ignored while invulnerable', () => {
    const first = takeHit(createHealth(5), 1, 1000, 500).health;
    const second = takeHit(first, 1, 1499, 500);
    expect(second.landed).toBe(false);
    expect(second.health.current).toBe(4);
  });

  it('lands again when invulnerability ends', () => {
    const first = takeHit(createHealth(5), 1, 1000, 500).health;
    const second = takeHit(first, 1, 1500, 500);
    expect(second.landed).toBe(true);
    expect(second.health.current).toBe(3);
  });

  it('reports invulnerability only before the end time', () => {
    const { health } = takeHit(createHealth(5), 1, 1000, 500);
    expect(isInvulnerable(health, 1499)).toBe(true);
    expect(isInvulnerable(health, 1500)).toBe(false);
  });

  it('does not mutate the health it receives', () => {
    const original = createHealth(5);
    takeHit(original, 1, 1000, 500);
    expect(original).toEqual({ current: 5, max: 5, invulnerableUntil: 0 });
  });
});
