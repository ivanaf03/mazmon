import { add as addToCollection } from '../../core/run/collection.js';
import { heldIdsOf } from '../../core/run/heldItems.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { add as addMember, replace } from '../../core/run/team.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { dropDuplicateCoin } from './coinDrop.js';
import { newMember } from './squad.js';

export const RECRUIT_CARD_SCENE = 'RecruitCard';
const COLLECTION_KEY = 'collection';

export function createRecruitDesk(scene, context) {
  const { flow, squad, pokedex, balance, text, saves } = context;

  function joinedNotice({ name }, returned) {
    const { joined, joinedReturning } = text.run;
    if (returned.length === 0) return fillTemplate(joined, { name });
    const items = returned.map((id) => pokedex.getItem(id).name).join(joinedReturning.separator);
    const template = returned.length > 1 ? joinedReturning.other : joinedReturning.one;
    return fillTemplate(template, { name, items });
  }

  function join(pokemon, member, replaceIndex) {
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
    showNotice(scene, joinedNotice(pokemon, returned));
  }

  return {
    payForDuplicate(pokemon, from) {
      dropDuplicateCoin(scene, {
        ...context,
        pokemon,
        from,
        onDropped: () =>
          showNotice(scene, fillTemplate(text.run.duplicateCoin, { name: pokemon.name })),
      });
    },
    openCard(pokemon, { onRecruit, onDecline }) {
      const member = newMember(pokemon, flow.roomLevel(), balance.formulas);
      scene.scene.pause();
      scene.scene.launch(RECRUIT_CARD_SCENE, {
        pokemonId: pokemon.id,
        newcomer: member,
        team: squad.team(),
        bag: flow.bag(),
        returnTo: scene.scene.key,
        onClose(decision) {
          if (!decision) return;
          if (!decision.recruit) {
            onDecline();
            return;
          }
          onRecruit();
          join(pokemon, member, decision.replaceIndex);
          flow.decideAlly(pokemon.id);
        },
      });
    },
  };
}
