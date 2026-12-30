import { roomOf } from '../../core/dungeon/floorPlan.js';
import { ROOM_CLASSES, oppositeSide } from '../../core/dungeon/layout.js';
import { REWARD_KINDS } from '../../core/dungeon/rewards.js';
import { DOOR_STATES, doorChanges, doorSideAt } from '../../core/rooms/doors.js';
import { removalFromKeys, removalKeys } from '../../core/rooms/obstacles.js';
import { rollHeldItem } from '../../core/run/heldItems.js';
import {
  FLOOR_USES,
  addDrops,
  brokenTilesOf,
  clearRoom,
  countBoss,
  countChampion,
  claimCoin,
  hasCoinFrom,
  countDamage,
  countDefeat,
  countRecruit,
  decideAlly,
  doorsOf,
  dropsAt,
  enterRoom,
  isAllyDecided,
  isCalm,
  isCleared,
  isUsed,
  markUsed,
  recordBroken,
  recordEquip,
  recordEvolution,
  recordProgress,
  recordRevive,
  resetFight,
  returnItem,
  startFight,
  takeDrop,
  useRest,
} from '../../core/run/runState.js';
import { doorPreviews } from '../../core/run/minimap.js';
import { REVIVE_ID } from '../../core/run/revives.js';
import { rollRestLight } from '../../core/run/restLight.js';
import { rollStone } from '../../core/run/stones.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { RUN_RESULTS } from '../../core/stats/playerStats.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { showDoorSigns } from '../rooms/doorSigns.js';
import { placeExit } from '../rooms/exitMarker.js';
import { markFinaleDoors } from '../rooms/finaleDoors.js';
import { feetOf } from '../rooms/navigator.js';
import { lockAndFadeOut } from '../rooms/transition.js';
import { createExitGate } from './exitGate.js';
import { HUD_SCENE, createHudReport } from './hudReport.js';
import { isPeaceful } from './roomVisit.js';
import { recordRunEnd } from './runRecord.js';
import { createSpecialFlow } from './specialFlow.js';

export const RUN_OUTCOMES = Object.freeze({
  victory: RUN_RESULTS.victory,
  defeat: RUN_RESULTS.defeat,
});
const ENEMY_TEAM = 'enemy';
const FLOOR_INTRO_SCENE = 'FloorIntro';
const ALLY_GIFT_CLASSES = [ROOM_CLASSES.ally, ROOM_CLASSES.secret, ROOM_CLASSES.legend];
const OUTCOME_SOUNDS = { victory: SOUND_EVENTS.victory, defeat: SOUND_EVENTS.defeat };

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

export function createRunFlow(scene, context) {
  const { session, visit, room, planner, layout, balance, text, saves, audio } = context;
  const { pokedex } = context;
  const { plan } = session;
  const { cell, roomClass } = visit.planned;
  const fadeMs = balance.dungeon.transitionFadeMs;
  const isAltar = roomClass === ROOM_CLASSES.altar;
  let run = resetFight(session.run, roomClass);
  let sides = visit.sides;
  let signs = null;
  const rewardRolls = {
    [REWARD_KINDS.stone]: rollRoomStone,
    [REWARD_KINDS.item]: rollRoomItem,
    [REWARD_KINDS.revive]: () => REVIVE_ID,
  };
  const report = createHudReport(scene.registry, { ...context, plan });

  const brokenKeys = brokenTilesOf(run, cell);
  if (brokenKeys.length > 0)
    room.change(room.model.rules.breakableLayer, removalFromKeys(room.model, brokenKeys));
  const exit = roomClass === ROOM_CLASSES.boss ? placeExit(scene, room, layout) : null;
  const gate = exit && createExitGate(exit, { text: text.run.exit, pending: leftBehind });
  markFinaleDoors(scene, { room, layout, sides: finaleSides(plan, run, visit.planned) });
  if (!scene.scene.isActive(HUD_SCENE)) scene.scene.launch(HUD_SCENE);
  if (isPeaceful(visit) && !isCleared(run, cell)) settlePeacefulRoom();

  function pendingAlly() {
    const { ally } = visit.planned;
    const isUnpaid = isAltar && !isUsed(run, FLOOR_USES.altar);
    return isUnpaid || isAllyDecided(run, cell) ? null : ally;
  }

  function leftBehind() {
    return {
      ally: pendingAlly() !== null,
      item: dropsAt(run, cell).length > 0,
    };
  }

  function showSigns() {
    signs?.destroy();
    signs = showDoorSigns(scene, { room, layout, previews: doorPreviews(plan, run) });
  }

  function openWays() {
    exit?.show();
    showSigns();
  }

  function settlePeacefulRoom() {
    run = clearRoom(run, cell);
    if (!isAltar) dropRewards();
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

  function settle(nextRun) {
    run = nextRun;
    saveProgress();
    report.forgetSquad();
    report.reportRoom(run);
  }

  function crackSide() {
    if (isUsed(run, FLOOR_USES.secret)) return null;
    return Object.keys(visit.planned.cracks)[0] ?? null;
  }

  function openCrack() {
    const opened = { [crackSide()]: DOOR_STATES.open };
    sides = { ...sides, ...opened };
    room.change(layout.outerLayer, doorChanges(layout.doors, opened));
    settle(markUsed(run, FLOOR_USES.secret));
    showSigns();
  }

  function springFight() {
    signs?.destroy();
    signs = null;
    settle(startFight(run, roomClass));
  }

  function sealPact() {
    run = markUsed(run, FLOOR_USES.altar);
    dropRewards();
    settle(run);
  }

  function rollRoomStone() {
    const { stoneTeamBias, secretTeamBias } = balance.stones;
    return rollStone(
      {
        seed: run.seed,
        floor: run.floor,
        cell,
        types: pokedex.allStones().map((stone) => stone.type),
        team: run.team.members.map((member) => pokedex.getPokemon(member.pokemonId)),
      },
      { stoneTeamBias: roomClass === ROOM_CLASSES.secret ? secretTeamBias : stoneTeamBias },
    );
  }

  function rollItem(rarities) {
    const { seed, floor } = run;
    const place = { seed, floor, cell, items: pokedex.poolHeldItems() };
    return rollHeldItem(place, rarities);
  }

  function rollRoomItem() {
    const { fixedItems, itemRarities } = balance.rewards;
    return fixedItems[roomClass] ?? rollItem(itemRarities);
  }

  function roomDrops() {
    return visit.planned.rewards
      .filter((kind) => rewardRolls[kind])
      .map((kind) => ({ kind, id: rewardRolls[kind]() }));
  }

  function dropRewards() {
    run = addDrops(run, cell, roomDrops());
  }

  function dropDuelPrize() {
    const id = rollItem(balance.specialRooms.dojo.prizeRarities);
    run = addDrops(run, cell, [{ kind: REWARD_KINDS.item, id }]);
  }

  function pickUp(kind) {
    run = takeDrop(run, cell, kind);
    report.forgetSquad();
    saveProgress();
    report.reportRoom(run);
  }

  function enter(squad) {
    if (isCalm(run, visit.planned)) openWays();
    saveRun();
    report.reportRoom(run);
    report.reportSquad(run, squad);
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
    lockAndFadeOut(scene, fadeMs, () => {
      captureProgress();
      scene.scene.restart(nextSession(run));
    });
  }

  function leave(side) {
    moveOn((current) => ({
      run: enterRoom(current, doorsOf(run, visit.planned)[side]),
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
    report.reportSquad(run, squad);
    if (!isCalm(run, visit.planned)) return;
    const tile = scene.terrain.tileAt(feetOf(squad.fighter.actor));
    if (gate?.letsThrough(tile)) return descend();
    const side = doorSideAt(layout.doors, sides, tile);
    if (side) leave(side);
  }

  return {
    team: run.team,
    enter,
    update,
    isCleared: () => isCleared(run, cell),
    isCalm: () => isCalm(run, visit.planned),
    isAllyGift: () => ALLY_GIFT_CLASSES.includes(roomClass),
    sides: () => sides,
    special: createSpecialFlow({ ...context, planned: visit.planned, readRun: () => run, settle }),
    roomDrops,
    crackSide,
    openCrack,
    springFight,
    sealPact,
    dropDuelPrize,
    pendingAlly,
    restLight() {
      if (roomClass !== ROOM_CLASSES.rest) return null;
      return rollRestLight({ seed: run.seed, floor: run.floor, cell }, balance.rest.lights);
    },
    isRestUsed: () => run.restUsed,
    recordRest: () => {
      run = useRest(run);
      saveProgress();
      report.reportRoom(run);
    },
    confirmExit() {
      if (gate?.isWaiting()) descend();
    },
    decideAlly: (recruitedId) => {
      run = decideAlly(run, cell);
      if (recruitedId !== null) run = countRecruit(run, recruitedId);
      saveProgress();
      report.reportRoom(run);
    },
    roomLevel: () => visit.planned.level,
    bag: () => run.bag,
    pendingDrop: (kind) => dropsAt(run, cell).find((drop) => drop.kind === kind)?.id ?? null,
    takeDrop: pickUp,
    returnItem: (itemId) => {
      run = returnItem(run, itemId);
    },
    recordEquip: (change) => {
      run = recordEquip(run, change);
      saveProgress();
    },
    recordTeam: () => {
      if (isCalm(run, visit.planned)) saveProgress();
    },
    recordRevive: () => {
      run = recordRevive(run);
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
    countChampion: () => {
      run = countChampion(run);
      saveProgress();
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
      dropRewards();
      saveRun();
      openWays();
      report.reportRoom(run);
    },
    onDefeat: () => finish(RUN_OUTCOMES.defeat),
    abandon: () => endRun(RUN_RESULTS.abandoned),
  };
}
