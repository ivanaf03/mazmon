import { MOMENTS } from '../../core/combat/banter.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { createCinematics } from '../boss/cinematic/cinematics.js';
import { createChampionFight } from '../combat/championFight.js';
import { dropCoins } from '../run/coinDrop.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { FILLS } from '../ui/theme.js';
import { createChampionPrize } from './championPrize.js';
import { createHost } from './host.js';

const NOTHING_TO_DO = Object.freeze({ update() {}, interact() {} });

export function createChampionStop(scene, context) {
  const { flow, squad, visit, balance, text, audio, effects, saves, arena } = context;
  const { coins } = balance.specialRooms.champion;
  const lines = text.run.champion;
  const color = FILLS.minimap.markers.champion;
  let stage = flow.isCleared() ? openPrize(false) : awaitChallenge();

  function openPrize(animated) {
    if (!flow.special.isChampionPrizePending()) return NOTHING_TO_DO;
    return createChampionPrize(scene, context, { animated });
  }

  function awaitChallenge() {
    const describe = () => fillTemplate(lines.prompt, { count: visit.hosts.length });
    const host = createHost(scene, context, { color, describe });
    audio.prepareMusic(MUSIC_TRACKS.champion);
    return {
      update: (actor) => host.update(actor),
      interact() {
        if (host.isNear(squad.fighter.actor)) startFight(host);
      },
    };
  }

  function startFight(host) {
    host.leave();
    flow.springFight();
    arena.trap();
    audio.playMusic(MUSIC_TRACKS.champion);
    const fight = createChampionFight(scene, {
      ...context,
      ...arena,
      rivals: visit.hosts,
      level: flow.special.levelCap(),
      lines,
      color,
    });
    stage = { ...NOTHING_TO_DO, ...fight };
    const stopListening = arena.combat.events.on(COMBAT_EVENTS.roomCleared, () => {
      stopListening();
      win(host.position);
    });
  }

  function win(from) {
    stage = NOTHING_TO_DO;
    flow.countChampion();
    dropCoins(scene, { saves, effects, amount: coins, from });
    audio.playMusic(visit.environment.music);
    createCinematics(scene).play({
      pokemon: visit.host,
      moment: MOMENTS.defeat,
      line: lines.farewell,
      onDone: reward,
    });
  }

  function reward() {
    showNotice(scene, fillTemplate(lines.won, { coins }));
    stage = openPrize(true);
  }

  return {
    update: (actor) => stage.update(actor),
    interact: () => stage.interact(),
    onRivalDefeat: (rival) => stage.onRivalDefeat(rival),
    callNextRound: () => false,
  };
}
