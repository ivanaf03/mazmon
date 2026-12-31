import { bandArea, circleArea } from '../../core/combat/boss/areas.js';
import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { angleBetween } from '../../core/movement/direction.js';
import { createCasts } from './casts.js';
import { showProp } from './props.js';
import { canReach, positionOf } from './targeting.js';

const FIST = { radius: 8, lead: 10 };

function destinationOf(from, aim, { range, settings }) {
  const distance = Math.min(range, distanceBetween(from, aim) + settings.radius);
  return pointAt(from, angleBetween(from, aim), distance);
}

export function createDashShape(kit) {
  function strikeWithin({ fighter, attack, hitIds }, radius) {
    const position = positionOf(fighter);
    const reach = radius + kit.hurtRadius;
    for (const foe of kit.foesOf(fighter)) {
      if (hitIds.has(foe.id) || distanceBetween(position, foe.actor) > reach) continue;
      if (!canReach(kit, position, foe, attack)) continue;
      hitIds.add(foe.id);
      kit.strike(fighter, foe, attack, position);
    }
  }

  function slam(cast) {
    const { slamRadius } = cast.attack.settings;
    if (slamRadius === undefined) return;
    const center = positionOf(cast.fighter);
    kit.floor.flash(circleArea(center, slamRadius), kit.lookOf(cast.attack));
    kit.effects.burst(center, {
      color: kit.colorOf(cast.attack.type),
      count: kit.effectRules.defeat.count,
      distance: slamRadius,
    });
    strikeWithin(cast, slamRadius);
  }

  function leaveEcho(cast) {
    if (cast.elapsedMs < cast.echoedAt + kit.effectRules.echo.everyMs) return;
    cast.echoedAt = cast.elapsedMs;
    kit.effects.echo(cast.fighter.actor, kit.colorOf(cast.attack.type));
  }

  function scorch({ fighter, attack, from }) {
    const track = bandArea(from, positionOf(fighter), attack.settings.radius * 2);
    kit.floor.flash(track, kit.lookOf(attack));
  }

  const casts = createCasts(kit, {
    advance(cast) {
      strikeWithin(cast, cast.attack.settings.radius);
      leaveEcho(cast);
      if (cast.elapsedMs < cast.attack.settings.durationMs) return true;
      scorch(cast);
      slam(cast);
      return false;
    },
    draw(graphics, cast) {
      const { fighter, attack, angle } = cast;
      const position = positionOf(fighter);
      const { x, y } = pointAt(position, angle, FIST.lead);
      showProp(kit, cast, { x, y, type: attack.type, radius: FIST.radius, angle });
    },
    finish: ({ actor }) => actor.setDashing(false),
  });

  return {
    animation: 'attack',
    perform(fighter, attack, aim) {
      const { actor } = fighter;
      const from = positionOf(fighter);
      const destination = destinationOf(from, aim, attack);
      const angle = angleBetween(from, aim);
      actor.lunge(destination, attack.settings.durationMs, kit.now());
      actor.setDashing(true);
      casts.start({ fighter, attack, actor, from, angle, echoedAt: 0, hitIds: new Set() });
    },
    update: casts.update,
    clearFrom: casts.clearFrom,
  };
}
