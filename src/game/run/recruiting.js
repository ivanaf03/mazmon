import { add as addToCollection } from '../../core/run/collection.js';
import { heldIdsOf } from '../../core/run/heldItems.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { add as addMember, replace } from '../../core/run/team.js';
import { allySound } from '../audio/soundEvents.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { RARITY_COLORS } from '../ui/theme.js';
import { createAllyEncounter } from './allyEncounter.js';
import { dropDuplicateCoin } from './coinDrop.js';
import { newMember } from './squad.js';

export const RECRUIT_CARD_SCENE = 'RecruitCard';
const COLLECTION_KEY = 'collection';

export function createRecruiting(scene, context) {
  const { flow, squad, pokedex, balance, text, room, saves, audio, greeting } = context;
  const pokemon = pokedex.getPokemon(flow.pendingAlly());
  const joinPrompt = fillTemplate(text.run.allyPrompt, { name: pokemon.name });
  const encounter = createAllyEncounter(scene, {
    room,
    pokemon,
    entrance: { ...balance.recruit.entrance[pokemon.rarity], color: RARITY_COLORS[pokemon.rarity] },
    feet: balance.actor.feet,
    interactDistance: balance.recruit.interactDistance,
    promptText: greeting?.prompt ?? joinPrompt,
    effects: context.effects,
  });
  let isGreetingPending = greeting !== null;
  if (flow.isCleared()) encounter.appear(false);
  if (flow.isAllyGift()) payForDuplicate();

  function payForDuplicate() {
    dropDuplicateCoin(scene, {
      ...context,
      pokemon,
      from: encounter.position,
      onDropped: () =>
        showNotice(scene, fillTemplate(text.run.duplicateCoin, { name: pokemon.name })),
    });
  }

  function joinedNotice(returned) {
    const { name } = pokemon;
    const { joined, joinedReturning } = text.run;
    if (returned.length === 0) return fillTemplate(joined, { name });
    const items = returned.map((id) => pokedex.getItem(id).name).join(joinedReturning.separator);
    const template = returned.length > 1 ? joinedReturning.other : joinedReturning.one;
    return fillTemplate(template, { name, items });
  }

  function join(member, replaceIndex) {
    const maxSize = balance.team.maxSize;
    const replaced = squad.team().members[replaceIndex];
    const returned = replaced ? heldIdsOf(replaced) : [];
    returned.forEach(flow.returnItem);
    squad.apply((team) =>
      replaceIndex === null
        ? addMember(team, member, maxSize)
        : replace(team, replaceIndex, member),
    );
    const collection = addToCollection(scene.registry.get(COLLECTION_KEY), pokemon.id);
    scene.registry.set(COLLECTION_KEY, collection);
    saves.save(SAVE_KINDS.collection, collection);
    showNotice(scene, joinedNotice(returned));
  }

  function decide(decision, member) {
    if (!decision) return;
    encounter.leave();
    if (decision.recruit) join(member, decision.replaceIndex);
    flow.decideAlly(decision.recruit);
  }

  function greet() {
    isGreetingPending = false;
    encounter.setPrompt(joinPrompt);
    greeting.play(pokemon, openCard);
  }

  function open() {
    if (!encounter.isNear(squad.fighter.actor)) return;
    if (isGreetingPending) greet();
    else openCard();
  }

  function openCard() {
    const member = newMember(pokemon, flow.roomLevel(), balance.formulas);
    scene.scene.pause();
    scene.scene.launch(RECRUIT_CARD_SCENE, {
      pokemonId: pokemon.id,
      newcomer: member,
      team: squad.team(),
      bag: flow.bag(),
      returnTo: scene.scene.key,
      onClose: (decision) => decide(decision, member),
    });
  }

  return {
    open,
    onCleared: () => {
      encounter.appear(true);
      audio.play(allySound(pokemon.rarity));
      payForDuplicate();
    },
    update: (actor) => encounter.update(actor),
  };
}
