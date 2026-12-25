import { ROOM_CLASSES, oppositeSide } from '../../core/dungeon/layout.js';
import { doorSideAt } from '../../core/rooms/doors.js';
import { removalFromKeys, removalKeys } from '../../core/rooms/obstacles.js';
import { minimapCells } from '../../core/run/minimap.js';
import {
  brokenTilesOf,
  clearRoom,
  decideAlly,
  enterRoom,
  isAllyDecided,
  isCleared,
  recordBroken,
  setTeam,
  useRest,
} from '../../core/run/runState.js';
import { isMemberDefeated } from '../../core/run/team.js';
import { placeExit } from '../rooms/exitMarker.js';
import { feetOf } from '../rooms/navigator.js';
import { lockAndFadeOut } from '../rooms/transition.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';

export const HUD_SCENE = 'Hud';
export const HUD_KEYS = Object.freeze({ room: 'hudRoom', team: 'hudTeam' });
export const RUN_OUTCOMES = Object.freeze({ victory: 'victory', defeat: 'defeat' });

const FULL_PERCENT = 100;

export function closeRun(scene, target, data) {
  scene.scene.stop(HUD_SCENE);
  scene.scene.start(target, data);
}

function isSameTile(first, second) {
  return Boolean(first && second) && first.x === second.x && first.y === second.y;
}

function teamView(team, cooldownMs) {
  return {
    leader: team.leader,
    switchReadyAt: team.switchReadyAt,
    switchCooldownMs: cooldownMs,
    members: team.members.map((member) => ({
      pokemonId: member.pokemonId,
      current: member.health.current,
      max: member.health.max,
      defeated: isMemberDefeated(member),
    })),
  };
}

export function createRunFlow(scene, context) {
  const { session, visit, room, planner, layout, balance, text } = context;
  const { plan } = session;
  const { cell, roomClass } = visit.planned;
  const fadeMs = balance.dungeon.transitionFadeMs;
  let run = session.run;
  let reported = { version: null, health: null };

  const brokenKeys = brokenTilesOf(run, cell);
  if (brokenKeys.length > 0)
    room.change(room.model.rules.breakableLayer, removalFromKeys(room.model, brokenKeys));
  const exit = roomClass === ROOM_CLASSES.boss ? placeExit(scene, room, layout) : null;
  if (!scene.scene.isActive(HUD_SCENE)) scene.scene.launch(HUD_SCENE);
  if (roomClass === ROOM_CLASSES.rest) rest();

  function rest() {
    if (run.restUsed) return;
    const ratio = balance.dungeon.restHealRatio;
    run = useRest(run, ratio);
    showNotice(
      scene,
      fillTemplate(text.run.rested, { percent: formatPercent(ratio * FULL_PERCENT, text) }),
    );
  }

  function publishRoom() {
    scene.registry.set(HUD_KEYS.room, {
      floor: run.floor,
      name: context.roomName,
      grid: plan.grid,
      cells: minimapCells(plan, run),
    });
  }

  function reportTeam(squad) {
    const health = squad.fighter.combatant.health.current;
    if (squad.version === reported.version && health === reported.health) return;
    reported = { version: squad.version, health };
    scene.registry.set(HUD_KEYS.team, teamView(squad.team(), balance.team.switchCooldownMs));
  }

  function enter(squad) {
    if (visit.enemies.length === 0 && !visit.boss) run = clearRoom(run, cell);
    if (isCleared(run, cell)) exit?.show();
    publishRoom();
    reportTeam(squad);
  }

  function finish(outcome) {
    const summary = { outcome, seed: run.seed, floor: run.floor };
    lockAndFadeOut(scene, fadeMs, () => closeRun(scene, 'GameOver', summary));
  }

  function moveOn(squad, nextSession) {
    lockAndFadeOut(scene, fadeMs, () =>
      scene.scene.restart(nextSession(setTeam(run, squad.team()))),
    );
  }

  function leave(squad, side) {
    moveOn(squad, (current) => ({
      run: enterRoom(current, visit.planned.doors[side]),
      plan,
      entrySide: oppositeSide(side),
      newFloor: false,
    }));
  }

  function descend(squad) {
    if (planner.isLastFloor(run)) return finish(RUN_OUTCOMES.victory);
    moveOn(squad, (current) => planner.advance(current));
  }

  function update(squad) {
    reportTeam(squad);
    if (!isCleared(run, cell)) return;
    const tile = scene.terrain.tileAt(feetOf(squad.fighter.actor));
    if (exit && isSameTile(tile, exit.tile)) return descend(squad);
    const side = doorSideAt(layout.doors, visit.sides, tile);
    if (side) leave(squad, side);
  }

  return {
    team: run.team,
    enter,
    update,
    isCleared: () => isCleared(run, cell),
    pendingAlly: () =>
      visit.planned.ally === null || isAllyDecided(run, cell) ? null : visit.planned.ally,
    decideAlly: () => {
      run = decideAlly(run, cell);
    },
    onBreak: (removal) => {
      run = recordBroken(run, cell, removalKeys(room.model, removal));
    },
    onCleared: () => {
      run = clearRoom(run, cell);
      exit?.show();
      publishRoom();
    },
    onDefeat: () => finish(RUN_OUTCOMES.defeat),
  };
}
