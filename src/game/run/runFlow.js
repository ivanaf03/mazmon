import { roomOf } from '../../core/dungeon/floorPlan.js';
import { ROOM_CLASSES, oppositeSide } from '../../core/dungeon/layout.js';
import { doorSideAt } from '../../core/rooms/doors.js';
import { removalFromKeys, removalKeys } from '../../core/rooms/obstacles.js';
import { minimapCells } from '../../core/run/minimap.js';
import {
  brokenTilesOf,
  clearRoom,
  countBoss,
  claimCoin,
  hasCoinFrom,
  countDamage,
  countDefeat,
  countRecruit,
  decideAlly,
  dropStone,
  enterRoom,
  isAllyDecided,
  isCleared,
  recordBroken,
  recordEvolution,
  recordProgress,
  stoneAt,
  takeStone,
  useRest,
} from '../../core/run/runState.js';
import { rollStone } from '../../core/run/stones.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { RUN_RESULTS } from '../../core/stats/playerStats.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { placeExit } from '../rooms/exitMarker.js';
import { markFinaleDoors } from '../rooms/finaleDoors.js';
import { feetOf } from '../rooms/navigator.js';
import { lockAndFadeOut } from '../rooms/transition.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { recordRunEnd } from './runRecord.js';
import { teamView } from './teamView.js';

export const HUD_SCENE = 'Hud';
export const HUD_KEYS = Object.freeze({
  room: 'hudRoom',
  team: 'hudTeam',
  covered: 'hudCovered',
  coins: 'hudCoins',
});
export const RUN_OUTCOMES = Object.freeze({
  victory: RUN_RESULTS.victory,
  defeat: RUN_RESULTS.defeat,
});
const ENEMY_TEAM = 'enemy';
const FLOOR_INTRO_SCENE = 'FloorIntro';
const OUTCOME_SOUNDS = { victory: SOUND_EVENTS.victory, defeat: SOUND_EVENTS.defeat };

const FULL_PERCENT = 100;

function finaleSides(plan, run, planned) {
  return Object.entries(planned.doors)
    .filter(([, cell]) => roomOf(plan, cell).roomClass === ROOM_CLASSES.boss)
    .filter(([, cell]) => !isCleared(run, cell))
    .map(([side]) => side);
}

export function closeRun(scene, target, data) {
  scene.scene.stop(HUD_SCENE);
  scene.scene.start(target, data);
}

function isSameTile(first, second) {
  return Boolean(first && second) && first.x === second.x && first.y === second.y;
}

export function createRunFlow(scene, context) {
  const { session, visit, room, planner, layout, balance, text, saves, audio } = context;
  const { pokedex } = context;
  const { plan } = session;
  const { cell, roomClass } = visit.planned;
  const fadeMs = balance.dungeon.transitionFadeMs;
  let run = session.run;
  let reported = { version: null, health: null };
  let restedNow = false;

  const brokenKeys = brokenTilesOf(run, cell);
  if (brokenKeys.length > 0)
    room.change(room.model.rules.breakableLayer, removalFromKeys(room.model, brokenKeys));
  const exit = roomClass === ROOM_CLASSES.boss ? placeExit(scene, room, layout) : null;
  markFinaleDoors(scene, { room, layout, sides: finaleSides(plan, run, visit.planned) });
  if (!scene.scene.isActive(HUD_SCENE)) scene.scene.launch(HUD_SCENE);
  if (roomClass === ROOM_CLASSES.rest) rest();

  function rest() {
    if (run.restUsed) return;
    const ratio = balance.dungeon.restHealRatio;
    run = useRest(run, ratio);
    restedNow = true;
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

  function viewOf(team) {
    return teamView(team, { bag: run.bag, cap: plan.levels.boss, pokedex, balance });
  }

  function reportTeam(squad) {
    const health = squad.fighter.combatant.health.current;
    if (squad.version === reported.version && health === reported.health) return;
    reported = { version: squad.version, health };
    scene.registry.set(HUD_KEYS.team, viewOf(squad.team()));
  }

  function saveRun() {
    saves.save(SAVE_KINDS.run, { run, entrySide: session.entrySide });
  }

  function captureProgress() {
    run = recordProgress(run, context.progress());
  }

  function saveProgress() {
    captureProgress();
    saveRun();
  }

  function rollRoomStone() {
    if (!visit.planned.encounter) return;
    const type = rollStone(
      {
        seed: run.seed,
        floor: run.floor,
        cell,
        types: pokedex.allStones().map((stone) => stone.type),
        team: run.team.members.map((member) => pokedex.getPokemon(member.pokemonId)),
      },
      balance.stones,
    );
    if (type !== null) run = dropStone(run, cell, type);
  }

  function enter(squad) {
    if (visit.enemies.length === 0 && visit.bosses.length === 0) run = clearRoom(run, cell);
    if (isCleared(run, cell)) exit?.show();
    saveRun();
    publishRoom();
    reportTeam(squad);
  }

  function summaryOf(outcome) {
    return {
      outcome,
      seed: run.seed,
      floor: run.floor,
      stats: run.stats,
      elapsedMs: run.elapsedMs,
      teamIds: run.team.members.map((member) => member.pokemonId),
    };
  }

  function endRun(result) {
    captureProgress();
    saves.remove(SAVE_KINDS.run);
    recordRunEnd(scene.registry, run, result);
  }

  function finish(outcome) {
    endRun(outcome);
    audio.stopMusic();
    audio.play(OUTCOME_SOUNDS[outcome]);
    lockAndFadeOut(scene, fadeMs, () => closeRun(scene, 'GameOver', summaryOf(outcome)));
  }

  function moveOn(nextSession) {
    captureProgress();
    lockAndFadeOut(scene, fadeMs, () => scene.scene.restart(nextSession(run)));
  }

  function leave(side) {
    moveOn((current) => ({
      run: enterRoom(current, visit.planned.doors[side]),
      plan,
      entrySide: oppositeSide(side),
      newFloor: false,
    }));
  }

  function descend() {
    if (planner.isLastFloor(run)) return finish(RUN_OUTCOMES.victory);
    captureProgress();
    const next = planner.advance(run);
    saves.save(SAVE_KINDS.run, { run: next.run, entrySide: next.entrySide });
    lockAndFadeOut(scene, fadeMs, () => closeRun(scene, FLOOR_INTRO_SCENE, next));
  }

  function update(squad) {
    reportTeam(squad);
    if (!isCleared(run, cell)) return;
    const tile = scene.terrain.tileAt(feetOf(squad.fighter.actor));
    if (exit && isSameTile(tile, exit.tile)) return descend();
    const side = doorSideAt(layout.doors, visit.sides, tile);
    if (side) leave(side);
  }

  return {
    team: run.team,
    restedNow: () => restedNow,
    enter,
    update,
    isCleared: () => isCleared(run, cell),
    pendingAlly: () =>
      visit.planned.ally === null || isAllyDecided(run, cell) ? null : visit.planned.ally,
    decideAlly: (recruited) => {
      run = decideAlly(run, cell);
      if (recruited) run = countRecruit(run, visit.planned.ally);
      saveProgress();
    },
    roomLevel: () => visit.planned.level,
    bag: () => run.bag,
    pendingStone: () => stoneAt(run, cell),
    takeStone: () => {
      run = takeStone(run, cell);
      reported = { version: null, health: null };
      saveProgress();
    },
    recordEvolution: (evolution) => {
      run = recordEvolution(run, evolution);
      saveProgress();
    },
    countDefeat: () => {
      run = countDefeat(run);
    },
    countBoss: () => {
      run = countBoss(run);
    },
    claimCoin: () => {
      if (hasCoinFrom(run, cell)) return false;
      run = claimCoin(run, cell);
      saveProgress();
      return true;
    },
    countDamage: (targetTeam, amount) => {
      run = countDamage(run, targetTeam === ENEMY_TEAM ? { dealt: amount } : { taken: amount });
    },
    onBreak: (removal) => {
      run = recordBroken(run, cell, removalKeys(room.model, removal));
    },
    onCleared: () => {
      run = clearRoom(run, cell);
      captureProgress();
      rollRoomStone();
      saveRun();
      exit?.show();
      publishRoom();
    },
    onDefeat: () => finish(RUN_OUTCOMES.defeat),
    abandon: () => endRun(RUN_RESULTS.abandoned),
  };
}
