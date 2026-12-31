import { floorProgress, minimapCells, minimapLinks } from '../../core/run/minimap.js';
import { totalOf } from '../../core/run/bag.js';
import { playSound } from '../audio/interfaceSound.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { teamView } from './teamView.js';

export const HUD_SCENE = 'Hud';
export const HUD_KEYS = Object.freeze({
  room: 'hudRoom',
  team: 'hudTeam',
  moves: 'hudMoves',
  waves: 'hudWaves',
  mapOpen: 'hudMapOpen',
  statsOpen: 'hudStatsOpen',
  pointerTaken: 'hudPointerTaken',
  covered: 'hudCovered',
  coins: 'hudCoins',
  bag: 'hudBag',
  notice: 'hudNotice',
  attackSlot: 'hudAttackSlot',
});

export const HUD_EVENTS = Object.freeze({
  swapMembers: 'hudSwapMembers',
  switchLeader: 'hudSwitchLeader',
  toggleStats: 'hudToggleStats',
});

const PANELS = [HUD_KEYS.mapOpen, HUD_KEYS.statsOpen];

export function showHudPanel(registry, panel, isOpen) {
  if (isOpen) PANELS.forEach((key) => registry.set(key, key === panel));
  else registry.set(panel, false);
}

export function toggleHudPanel(registry, panel) {
  const isOpen = !registry.get(panel);
  playSound({ registry }, isOpen ? SOUND_EVENTS.open : SOUND_EVENTS.back);
  showHudPanel(registry, panel, isOpen);
}

const NOTHING_REPORTED = Object.freeze({ version: null, health: null, readyAt: null });

export function createHudReport(registry, { plan, roomName, pokedex, balance, now }) {
  let reported = NOTHING_REPORTED;

  function reportRoom(run) {
    registry.set(HUD_KEYS.room, {
      floor: run.floor,
      name: roomName,
      cells: minimapCells(plan, run),
      links: minimapLinks(plan, run),
      progress: floorProgress(plan, run),
    });
  }

  function reportTeam(run, squad) {
    const context = { bag: run.bag, cap: plan.levels.boss, pokedex, balance };
    registry.set(HUD_KEYS.team, teamView(squad.team(), context));
    registry.set(HUD_KEYS.bag, totalOf(run.bag));
  }

  function reportMoves({ slots }, readyAt) {
    registry.set(HUD_KEYS.moves, {
      readyAt,
      rechargeMs: Math.max(0, readyAt - now()),
      moves: slots.map(({ attack }) => ({ name: attack.name, type: attack.type })),
    });
  }

  function reportSquad(run, squad) {
    const { version, fighter } = squad;
    const health = fighter.combatant.health.current;
    const readyAt = Math.max(...fighter.slots.map((slot) => slot.readyAt));
    const isSameSquad = version === reported.version;
    if (!isSameSquad || health !== reported.health) reportTeam(run, squad);
    if (!isSameSquad || readyAt !== reported.readyAt) reportMoves(fighter, readyAt);
    reported = { version, health, readyAt };
  }

  return {
    reportRoom,
    reportSquad,
    forgetSquad() {
      reported = NOTHING_REPORTED;
    },
  };
}
