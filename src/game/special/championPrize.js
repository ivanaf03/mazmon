import { pointAt } from '../../core/combat/geometry.js';
import { allySound } from '../audio/soundEvents.js';
import { centerPosition, openPositionNear } from '../rooms/placement.js';
import { createAllyEncounter } from '../run/allyEncounter.js';
import { createRecruitDesk } from '../run/recruitDesk.js';
import { fillTemplate } from '../ui/format.js';
import { RARITY_COLORS } from '../ui/theme.js';
import { nearestSpot } from './nearestSpot.js';

const HALF_TURN = Math.PI;

function prizePositions({ room, balance }, count) {
  const { feet } = balance.actor;
  const center = centerPosition(room, feet);
  const { prizeRadius } = balance.specialRooms.champion;
  return Array.from({ length: count }, (_, index) => {
    const angle = HALF_TURN + (HALF_TURN * index) / (count - 1);
    return openPositionNear(room, pointAt(center, angle, prizeRadius), feet);
  });
}

export function createChampionPrize(scene, context, { animated }) {
  const { visit, room, balance, text, squad, audio, effects } = context;
  const { interactDistance, entrance } = balance.recruit;
  const desk = createRecruitDesk(scene, context);
  const positions = prizePositions(context, visit.hosts.length);
  let stands = visit.hosts.map(createStand);

  function createStand(pokemon, index) {
    const { rarity, name } = pokemon;
    const encounter = createAllyEncounter(scene, {
      room,
      pokemon,
      position: positions[index],
      entrance: { ...entrance[rarity], color: RARITY_COLORS[rarity] },
      feet: balance.actor.feet,
      interactDistance,
      describe: () => fillTemplate(text.run.champion.prize, { name }),
      effects,
    });
    encounter.appear(animated);
    return { pokemon, encounter, ...positions[index] };
  }

  function close() {
    stands.forEach(({ encounter }) => encounter.leave());
    stands = [];
  }

  if (animated) audio.play(allySound(visit.host.rarity));

  return {
    update: (actor) => stands.forEach(({ encounter }) => encounter.update(actor)),
    interact() {
      const stand = nearestSpot(stands, squad.fighter.actor, interactDistance);
      if (!stand) return;
      const { pokemon, encounter } = stand;
      desk.openCard(pokemon, {
        onRecruit() {
          close();
          desk.payForDuplicate(pokemon, encounter.position);
        },
        onDecline() {},
      });
    },
  };
}
