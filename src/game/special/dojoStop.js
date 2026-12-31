import { duelBlock, duelPrize } from '../../core/run/duel.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { createDuel } from '../combat/duel.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

export function createDojoStop(scene, context) {
  const { flow, squad, visit, pokedex, balance, text, arena, audio } = context;
  if (flow.isCleared()) return null;
  audio.prepareMusic(MUSIC_TRACKS.duel);
  const { dojo } = balance.specialRooms;
  const labels = text.run.dojo;
  const color = FILLS.minimap.markers.dojo;
  const cap = flow.special.levelCap();
  const host = createHost(scene, context, { color });
  let duel = null;

  function terms() {
    const { combatant } = squad.fighter;
    return {
      name: visit.host.name,
      count: visit.hosts.length,
      leader: pokedex.getPokemon(combatant.pokemonId).name,
      level: combatant.level,
      levels: duelPrize(combatant, cap, dojo),
    };
  }

  function onRound(newcomers) {
    const names = newcomers.map(({ name }) => name).join(text.boss.pairSeparator);
    showNotice(scene, fillTemplate(labels.round, { ...terms(), names }));
  }

  function onEnd(hasWon) {
    audio.playMusic(visit.environment.music);
    if (hasWon) {
      arena.train(dojo.levels);
      flow.dropDuelPrize();
    } else arena.endFight();
    showNotice(scene, fillTemplate(hasWon ? labels.won : labels.lost, terms()));
  }

  function start() {
    host.leave();
    flow.springFight();
    arena.trap();
    audio.playMusic(MUSIC_TRACKS.duel);
    duel = createDuel(scene, {
      ...context,
      ...arena,
      rivals: visit.hosts,
      color,
      onRound,
      onEnd,
    });
  }

  return {
    update(actor) {
      if (duel) {
        duel.update();
        return;
      }
      const block = duelBlock(squad.fighter.combatant, cap);
      host.setPrompt(() => fillTemplate(labels.prompts[block ?? 'ready'], terms()));
      host.update(actor);
    },
    interact() {
      const { actor, combatant } = squad.fighter;
      if (!duel && host.isNear(actor) && duelBlock(combatant, cap) === null) start();
    },
    onRivalDefeat: (rival) => duel.onRivalDefeat(rival),
    callNextRound: () => duel.callNextRound(),
  };
}
