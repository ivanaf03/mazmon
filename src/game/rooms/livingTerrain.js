import { anyAreaContains } from '../../core/combat/boss/areas.js';
import { arenaOf, shiftArena } from '../../core/combat/boss/arena.js';
import { terrainStrike } from '../../core/combat/livingTerrain.js';
import { shapeSound } from '../audio/soundEvents.js';
import { showNotice } from '../ui/notice.js';

const STRIKE_SOUND = shapeSound('fissure');
const ROOM_ORIGIN = Object.freeze({ x: 0, y: 0 });
const NO_MARGIN = 0;

export function createLivingTerrain(scene, context) {
  const { event, balance, room, fighters, combat, telegraphs, player, hasFoes } = context;
  const { roll, audio, notice } = context;
  const { firstDelayMs, intervalMs, warningMs, healthShare, kinds } = balance.livingTerrain;
  const { hurtRadius } = balance.actor;
  const kind = kinds[event];
  const look = { color: context.colorOf(kind.type), type: kind.type };
  const arena = shiftArena(arenaOf(room.model, NO_MARGIN), room.toWorld(ROOM_ORIGIN));
  let untilWarningMs = firstDelayMs;
  let strike = null;

  function warn() {
    const { x, y } = player().actor;
    const areas = terrainStrike(kind, { arena, target: { x, y } }, roll);
    strike = { areas, remainingMs: warningMs };
    areas.forEach((area) => telegraphs.warn(area, look, warningMs));
  }

  function land({ areas }) {
    strike = null;
    untilWarningMs = intervalMs - warningMs;
    areas.forEach((area) => telegraphs.flash(area, look));
    audio.play(STRIKE_SOUND);
    fighters
      .living()
      .filter(({ actor }) => anyAreaContains(areas, actor, hurtRadius))
      .forEach((fighter) => combat.scorch(fighter, { healthShare, effects: kind.effects }));
  }

  showNotice(scene, notice);
  return {
    update(delta) {
      if (!hasFoes()) return;
      if (strike) {
        strike.remainingMs -= delta;
        if (strike.remainingMs <= 0) land(strike);
        return;
      }
      untilWarningMs -= delta;
      if (untilWarningMs <= 0) warn();
    },
  };
}
