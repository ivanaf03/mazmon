import { duelBlock, duelPrize } from '../../core/run/duel.js';
import { createDuel } from '../combat/duel.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

export function createDojoStop(scene, context) {
  const { flow, squad, visit, pokedex, balance, audio, effects, text, arena } = context;
  if (flow.isCleared()) return null;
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
      leader: pokedex.getPokemon(combatant.pokemonId).name,
      level: combatant.level,
      levels: duelPrize(combatant, cap, dojo),
    };
  }

  function onEnd(hasWon) {
    if (hasWon) arena.train(dojo.levels);
    else arena.endFight();
    showNotice(scene, fillTemplate(hasWon ? labels.won : labels.lost, terms()));
  }

  function start() {
    host.leave();
    flow.springFight();
    arena.trap();
    effects.reward(host.position, color);
    audio.play(SOUND_EVENTS.bossWarning);
    showNotice(scene, fillTemplate(labels.start, terms()));
    duel = createDuel(scene, { ...context, ...arena, pokemon: visit.host, onEnd });
  }

  return {
    update(actor) {
      if (duel) {
        duel.update();
        return;
      }
      const block = duelBlock(squad.fighter.combatant, cap);
      host.setPrompt(fillTemplate(labels.prompts[block ?? 'ready'], terms()));
      host.update(actor);
    },
    interact() {
      const { actor, combatant } = squad.fighter;
      if (!duel && host.isNear(actor) && duelBlock(combatant, cap) === null) start();
    },
    onRivalDefeat: () => duel.onRivalDefeat(),
  };
}
