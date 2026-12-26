import { areaContains } from '../../core/combat/boss/areas.js';
import { scalePower } from '../../core/combat/effects/scaleEffect.js';

export function createBossZones({ telegraphs, combat, boss, foes, hurtRadius, damageMultiplier }) {
  let zones = [];

  function scaledPower(power) {
    return power > 0 ? scalePower(power * damageMultiplier, boss.combatant.growth) : 0;
  }

  function tick({ area, linger }) {
    const amount = scaledPower(linger.power);
    for (const foe of foes()) {
      if (!foe.alive || !areaContains(area, foe.actor, hurtRadius)) continue;
      if (amount > 0) combat.hurt(boss, foe, amount);
      if (foe.alive) combat.afflict(boss, foe, linger.effects);
    }
  }

  return {
    leave(areas, linger, color) {
      if (!linger) return;
      for (const area of areas) {
        zones.push({ area, linger, remainingMs: linger.durationMs, sinceTickMs: 0 });
        telegraphs.zone(area, color, linger.durationMs);
      }
    },
    update(delta) {
      for (const zone of [...zones]) {
        zone.remainingMs -= delta;
        zone.sinceTickMs += delta;
        if (zone.sinceTickMs < zone.linger.tickMs) continue;
        zone.sinceTickMs -= zone.linger.tickMs;
        tick(zone);
      }
      zones = zones.filter((zone) => zone.remainingMs > 0);
    },
    areas: () => zones.map((zone) => zone.area),
    clear() {
      zones = [];
    },
  };
}
