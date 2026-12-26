import { scalePower } from '../../core/combat/effects/scaleEffect.js';
import { isInCircle } from '../../core/combat/geometry.js';
import { drawCircle } from './drawing.js';
import { canReach, styleFor } from './targeting.js';

const ZONE_DEPTH = 1;

function tickZone(kit, zone) {
  const { durationMs, tickMs, power } = zone.attack.settings.zone;
  const amount = scalePower(power, zone.fighter.combatant.growth);
  const due = Math.floor(Math.min(zone.elapsedMs, durationMs) / tickMs);
  for (; zone.ticksDealt < due; zone.ticksDealt += 1) {
    for (const foe of kit.foesOf(zone.fighter)) {
      if (!isInCircle(zone.center, zone.attack.settings.radius, foe.actor, kit.hurtRadius))
        continue;
      if (canReach(kit, zone.center, foe, zone.attack)) kit.hurt(zone.fighter, foe, amount);
    }
  }
}

export function createZones(kit, size) {
  const zones = Array.from({ length: size }, () => ({
    active: false,
    graphics: kit.scene.add.graphics().setDepth(ZONE_DEPTH).setVisible(false),
  }));

  function spawn(fighter, attack, center) {
    const zone = zones.find((candidate) => !candidate.active);
    if (!zone) return;
    Object.assign(zone, { active: true, fighter, attack, center, elapsedMs: 0, ticksDealt: 0 });
    const style = styleFor(kit, attack, kit.visuals.zoneAlpha);
    zone.graphics.clear().setVisible(true);
    drawCircle(zone.graphics, center, attack.settings.radius, style);
  }

  function update(delta) {
    for (const zone of zones) {
      if (!zone.active) continue;
      zone.elapsedMs += delta;
      tickZone(kit, zone);
      if (zone.elapsedMs < zone.attack.settings.zone.durationMs) continue;
      zone.active = false;
      zone.graphics.setVisible(false);
    }
  }

  function clearFrom(fighter) {
    for (const zone of zones) {
      if (!zone.active || zone.fighter !== fighter) continue;
      zone.active = false;
      zone.graphics.setVisible(false);
    }
  }

  function isActive(fighter, attack) {
    return zones.some((zone) => zone.active && zone.fighter === fighter && zone.attack === attack);
  }

  return { spawn, update, clearFrom, isActive };
}
