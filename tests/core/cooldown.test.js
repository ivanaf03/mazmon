import { describe, expect, it } from 'vitest';
import { createCooldown, isCooldownReady, startCooldown } from '../../src/core/combat/cooldown.js';

describe('cooldown', () => {
  it('starts ready', () => {
    expect(isCooldownReady(createCooldown(), 0)).toBe(true);
  });

  it('is not ready before the duration passes', () => {
    const cooldown = startCooldown(createCooldown(), 1000, 250);
    expect(isCooldownReady(cooldown, 1249)).toBe(false);
  });

  it('is ready exactly when the duration passes', () => {
    const cooldown = startCooldown(createCooldown(), 1000, 250);
    expect(isCooldownReady(cooldown, 1250)).toBe(true);
  });

  it('does not mutate the cooldown it receives', () => {
    const original = createCooldown();
    startCooldown(original, 1000, 250);
    expect(original.readyAt).toBe(0);
  });
});
