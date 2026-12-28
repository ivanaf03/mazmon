import { circleArea } from '../../core/combat/boss/areas.js';
import { scalePower } from '../../core/combat/effects/scaleEffect.js';
import { isInCircle } from '../../core/combat/geometry.js';
import { canReach, styleFor } from './targeting.js';

const ZONE_DEPTH = 1;
const NO_EFFECTS = Object.freeze([]);

function affect(kit, { fighter, spec }, foe) {
  const { power, effects = NO_EFFECTS } = spec;
  if (power) kit.hurt(fighter, foe, scalePower(power, fighter.combatant.growth));
  if (foe.alive) kit.afflict(fighter, foe, effects);
}

export function createZones(kit, size) {
  const zones = Array.from({ length: size }, () => ({
    active: false,
    graphics: kit.scene.add.graphics().setDepth(ZONE_DEPTH).setVisible(false),
    motifs: null,
  }));
  const isInside = ({ center, spec }, { actor }) =>
    isInCircle(center, spec.radius, actor, kit.hurtRadius);

  function release(zone) {
    zone.active = false;
    zone.graphics.setVisible(false);
    zone.motifs?.release();
    zone.motifs = null;
  }

  function activeOf(fighter, attack) {
    return zones.filter(
      (zone) => zone.active && zone.fighter === fighter && zone.attack.id === attack.id,
    );
  }

  function makeRoom(fighter, attack, { maxActive = Infinity }) {
    const active = activeOf(fighter, attack);
    if (active.length < maxActive) return;
    release(active.reduce((oldest, zone) => (zone.elapsedMs > oldest.elapsedMs ? zone : oldest)));
  }

  function spawn({ fighter, attack, center, spec, draw, hasMotifs = false }) {
    makeRoom(fighter, attack, spec);
    const zone = zones.find((candidate) => !candidate.active);
    if (!zone) return;
    const start = { active: true, elapsedMs: 0, ticksDealt: 0 };
    Object.assign(zone, { fighter, attack, center, spec, ...start });
    zone.graphics.clear().setVisible(true);
    if (hasMotifs) zone.motifs = kit.motifs.hold(attack.type, circleArea(center, spec.radius));
    draw(zone.graphics, center, spec.radius, styleFor(kit, attack, kit.visuals.zoneAlpha));
  }

  function tick(zone) {
    const { durationMs, tickMs } = zone.spec;
    const due = Math.floor(Math.min(zone.elapsedMs, durationMs) / tickMs);
    for (; zone.ticksDealt < due; zone.ticksDealt += 1) {
      for (const foe of kit.foesOf(zone.fighter)) {
        if (isInside(zone, foe) && canReach(kit, zone.center, foe, zone.attack))
          affect(kit, zone, foe);
      }
    }
  }

  function update(delta) {
    for (const zone of zones) {
      if (!zone.active) continue;
      zone.elapsedMs += delta;
      tick(zone);
      if (zone.elapsedMs >= zone.spec.durationMs) release(zone);
    }
  }

  return {
    spawn,
    update,
    clearFrom: (fighter) =>
      zones.filter((zone) => zone.active && zone.fighter === fighter).forEach(release),
    countActive: (fighter, attack) => activeOf(fighter, attack).length,
    hasTrapped: ({ team }, foe) =>
      zones.some(
        (zone) =>
          zone.active &&
          zone.fighter.team === team &&
          zone.spec.preyMultiplier !== undefined &&
          isInside(zone, foe),
      ),
    against: (team) =>
      zones
        .filter((zone) => zone.active && zone.fighter.team !== team)
        .map(({ center, spec }) => ({ center, radius: spec.radius })),
  };
}
