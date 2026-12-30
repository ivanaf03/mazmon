import { REWARD_KINDS } from '../../core/dungeon/rewards.js';
import { altarCost, canPayAltar, payAltar } from '../../core/run/altar.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate, formatPercent } from '../ui/format.js';
import { describeEffects } from '../ui/itemText.js';
import { showNotice } from '../ui/notice.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

const FULL_PERCENT = 100;

function describeOffer({ flow, visit, pokedex, text }) {
  const { ally, rewards } = visit.planned;
  if (rewards.includes(REWARD_KINDS.ally)) return pokedex.getPokemon(ally).name;
  const [{ id }] = flow.roomDrops();
  const item = pokedex.getItem(id);
  if (!item.effects) return item.name;
  return `${item.name}\n${describeEffects(item, { text, typeChart: pokedex.typeChart })}`;
}

export function createAltarStop(scene, context) {
  const { flow, squad, pokedex, balance, effects, audio, text, releaseRewards } = context;
  if (flow.special.isAltarUsed()) return null;
  const rules = balance.specialRooms.altar;
  const labels = text.run.altar;
  const color = FILLS.minimap.markers.altar;
  const offer = fillTemplate(labels.offer, { offer: describeOffer(context) });
  const percent = formatPercent(rules.healthCost * FULL_PERCENT, text);
  const host = createHost(scene, context, { color });
  let isOpen = true;

  function terms() {
    const { combatant } = squad.fighter;
    const leader = pokedex.getPokemon(combatant.pokemonId).name;
    return { offer, leader, percent, cost: altarCost(combatant, rules) };
  }

  function seal() {
    const paid = fillTemplate(labels.paid, terms());
    isOpen = false;
    squad.apply((team) => payAltar(team, rules));
    flow.sealPact();
    host.explode(releaseRewards);
    effects.defeat(squad.fighter.actor, color);
    audio.play(SOUND_EVENTS.hurt);
    showNotice(scene, paid);
  }

  return {
    update(actor) {
      if (!isOpen) return;
      const template = canPayAltar(squad.fighter.combatant, rules) ? labels.price : labels.tooWeak;
      host.setPrompt(() => fillTemplate(template, terms()));
      host.update(actor);
    },
    interact() {
      const { actor, combatant } = squad.fighter;
      if (isOpen && host.isNear(actor) && canPayAltar(combatant, rules)) seal();
    },
  };
}
