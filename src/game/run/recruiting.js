import { allySound } from '../audio/soundEvents.js';
import { fillTemplate } from '../ui/format.js';
import { RARITY_COLORS } from '../ui/theme.js';
import { createAllyEncounter } from './allyEncounter.js';
import { createRecruitDesk } from './recruitDesk.js';

export function createRecruiting(scene, context) {
  const { flow, squad, pokedex, balance, text, room, audio, greeting } = context;
  const pokemon = pokedex.getPokemon(flow.pendingAlly());
  const joinPrompt = () => fillTemplate(text.run.allyPrompt, { name: pokemon.name });
  const desk = createRecruitDesk(scene, context);
  const encounter = createAllyEncounter(scene, {
    room,
    pokemon,
    entrance: { ...balance.recruit.entrance[pokemon.rarity], color: RARITY_COLORS[pokemon.rarity] },
    feet: balance.actor.feet,
    interactDistance: balance.recruit.interactDistance,
    describe: greeting?.describe ?? joinPrompt,
    effects: context.effects,
  });
  let isGreetingPending = greeting !== null;
  if (flow.isCleared()) encounter.appear(false);
  if (flow.isAllyGift()) payForDuplicate();

  function payForDuplicate() {
    desk.payForDuplicate(pokemon, encounter.position);
  }

  function openCard() {
    desk.openCard(pokemon, {
      onRecruit: encounter.leave,
      onDecline() {
        encounter.leave();
        flow.decideAlly(null);
      },
    });
  }

  function greet() {
    isGreetingPending = false;
    encounter.setPrompt(joinPrompt);
    greeting.play(pokemon, openCard);
  }

  return {
    open() {
      if (!encounter.isNear(squad.fighter.actor)) return;
      if (isGreetingPending) greet();
      else openCard();
    },
    onCleared: () => {
      encounter.appear(true);
      audio.play(allySound(pokemon.rarity));
      payForDuplicate();
    },
    update: (actor) => encounter.update(actor),
  };
}
