import { setCombatantHealth } from '../../core/combat/combatant.js';
import { ROOM_CLASSES, oppositeSide } from '../../core/dungeon/layout.js';
import { doorSideAt } from '../../core/rooms/doors.js';
import { removalFromKeys, removalKeys } from '../../core/rooms/obstacles.js';
import { minimapCells } from '../../core/run/minimap.js';
import {
  brokenTilesOf,
  clearRoom,
  enterRoom,
  isCleared,
  recordBroken,
  setHealth,
  useRest,
} from '../../core/run/runState.js';
import { placeExit } from '../rooms/exitMarker.js';
import { feetOf } from '../rooms/navigator.js';
import { lockAndFadeOut } from '../rooms/transition.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';

export const HUD_SCENE = 'Hud';
export const HUD_KEYS = Object.freeze({ room: 'hudRoom', health: 'hudHealth' });
export const RUN_OUTCOMES = Object.freeze({ victory: 'victory', defeat: 'defeat' });

export function closeRun(scene, target, data) {
  scene.scene.stop(HUD_SCENE);
  scene.scene.start(target, data);
}

function isSameTile(first, second) {
  return Boolean(first && second) && first.x === second.x && first.y === second.y;
}

export function createRunFlow(scene, context) {
  const { session, visit, room, planner, layout, balance, text } = context;
  const { plan } = session;
  const { cell, roomClass } = visit.planned;
  const fadeMs = balance.dungeon.transitionFadeMs;
  let run = session.run;
  let reportedHealth = null;

  const brokenKeys = brokenTilesOf(run, cell);
  if (brokenKeys.length > 0) room.change(room.model.rules.breakableLayer, removalFromKeys(room.model, brokenKeys));
  const exitTile = roomClass === ROOM_CLASSES.boss ? placeExit(scene, room, layout) : null;
  if (!scene.scene.isActive(HUD_SCENE)) scene.scene.launch(HUD_SCENE);

  function publishRoom() {
    scene.registry.set(HUD_KEYS.room, {
      floor: run.floor,
      name: context.roomName,
      grid: plan.grid,
      cells: minimapCells(plan, run),
    });
  }

  function reportHealth(player) {
    const { current, max } = player.combatant.health;
    if (current === reportedHealth) return;
    reportedHealth = current;
    scene.registry.set(HUD_KEYS.health, { current, max });
  }

  function rest(player) {
    if (run.restUsed) return;
    const maxHealth = player.combatant.health.max;
    const amount = Math.round(maxHealth * balance.dungeon.restHealRatio);
    run = useRest(run, { amount, maxHealth });
    showNotice(scene, fillTemplate(text.rested, { amount }));
  }

  function enter(player) {
    if (roomClass === ROOM_CLASSES.rest) rest(player);
    player.combatant = setCombatantHealth(player.combatant, run.health);
    if (visit.enemies.length === 0) run = clearRoom(run, cell);
    publishRoom();
    reportHealth(player);
  }

  function finish(outcome) {
    const summary = { outcome, seed: run.seed, floor: run.floor };
    lockAndFadeOut(scene, fadeMs, () => closeRun(scene, 'GameOver', summary));
  }

  function moveOn(player, nextSession) {
    lockAndFadeOut(scene, fadeMs, () => scene.scene.restart(nextSession(setHealth(run, player.combatant.health.current))));
  }

  function leave(player, side) {
    moveOn(player, (current) => ({
      run: enterRoom(current, visit.planned.doors[side]),
      plan,
      entrySide: oppositeSide(side),
      newFloor: false,
    }));
  }

  function descend(player) {
    if (planner.isLastFloor(run)) return finish(RUN_OUTCOMES.victory);
    moveOn(player, (current) => planner.advance(current));
  }

  function update(player) {
    reportHealth(player);
    if (!isCleared(run, cell)) return;
    const tile = scene.terrain.tileAt(feetOf(player.actor));
    if (isSameTile(tile, exitTile)) return descend(player);
    const side = doorSideAt(layout.doors, visit.sides, tile);
    if (side) leave(player, side);
  }

  return {
    enter,
    update,
    onBreak: (removal) => {
      run = recordBroken(run, cell, removalKeys(room.model, removal));
    },
    onCleared: () => {
      run = clearRoom(run, cell);
      publishRoom();
    },
    onDefeat: () => finish(RUN_OUTCOMES.defeat),
  };
}
