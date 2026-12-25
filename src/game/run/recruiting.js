import { add as addToCollection } from '../../core/run/collection.js';
import { add as addMember, replace } from '../../core/run/team.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { createAllyEncounter } from './allyEncounter.js';
import { newMember } from './squad.js';

export const RECRUIT_CARD_SCENE = 'RecruitCard';
const COLLECTION_KEY = 'collection';

export function createRecruiting(scene, context) {
  const { flow, squad, pokedex, balance, text, room } = context;
  const pokemon = pokedex.getPokemon(flow.pendingAlly());
  const encounter = createAllyEncounter(scene, {
    room,
    pokemon,
    entrance: balance.recruit.entrance[pokemon.rarity],
    feet: balance.actor.feet,
    interactDistance: balance.recruit.interactDistance,
    promptText: text.run.allyPrompt,
  });
  if (flow.isCleared()) encounter.appear(false);

  function join(member, replaceIndex) {
    const maxSize = balance.team.maxSize;
    squad.apply((team) =>
      replaceIndex === null
        ? addMember(team, member, maxSize)
        : replace(team, replaceIndex, member),
    );
    scene.registry.set(
      COLLECTION_KEY,
      addToCollection(scene.registry.get(COLLECTION_KEY), pokemon.id),
    );
    showNotice(scene, fillTemplate(text.run.joined, { name: pokemon.name }));
  }

  function decide(decision, member) {
    if (!decision) return;
    flow.decideAlly();
    encounter.leave();
    if (decision.recruit) join(member, decision.replaceIndex);
  }

  function open() {
    if (!encounter.isNear(squad.fighter.actor)) return;
    const member = newMember(pokemon, balance.formulas);
    scene.scene.pause();
    scene.scene.launch(RECRUIT_CARD_SCENE, {
      pokemonId: pokemon.id,
      newcomerHealth: member.health,
      team: squad.team(),
      returnTo: scene.scene.key,
      onClose: (decision) => decide(decision, member),
    });
  }

  return {
    open,
    onCleared: () => encounter.appear(true),
    update: (actor) => encounter.update(actor),
  };
}
