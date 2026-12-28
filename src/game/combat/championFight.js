import { MOMENTS } from '../../core/combat/banter.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { createCinematics } from '../boss/cinematic/cinematics.js';
import { ELITE_MOMENTS } from '../boss/cinematic/stagings.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';
import { createAlpha } from './alpha.js';
import { spawnElite } from './eliteSpawn.js';
import { arrivalPositions } from './roomSpawns.js';

const ACE_ROW = 0;

export function createChampionFight(scene, context) {
  const { rivals, level, squad, balance, lines, audio, effects, color, spawnContext } = context;
  const { multipliers, rageSpeed } = balance.specialRooms.champion;
  const [acePokemon, ...partnerPokemon] = rivals;
  const cinematics = createCinematics(scene);
  const ace = createAlpha(scene, context, {
    pokemon: acePokemon,
    level,
    multipliers: multipliers.ace,
    traits: { isRival: true },
    row: ACE_ROW,
  });
  const partners = spawnPartners();

  function spawnPartners() {
    const positions = arrivalPositions(spawnContext, {
      wave: partnerPokemon,
      player: squad.fighter,
    });
    return partnerPokemon.map((pokemon, index) =>
      spawnElite(scene, context, {
        pokemon,
        level,
        multipliers: multipliers.partner,
        traits: { isRival: true, hasBar: true },
        position: positions[index],
      }),
    );
  }

  function introduce() {
    rivals.forEach((pokemon) =>
      cinematics.play({ pokemon, moment: ELITE_MOMENTS.champion, line: lines.intro[pokemon.id] }),
    );
  }

  function enrage() {
    const { fighter } = ace;
    fighter.combatant = {
      ...fighter.combatant,
      speed: Math.round(fighter.combatant.speed * rageSpeed),
    };
    fighter.actor.setBaseTint(FEEDBACK_COLORS.phaseTint);
    effects.reward(fighter.actor, color);
  }

  [ace.fighter, ...partners].forEach(({ actor }) => effects.reward(actor, color));
  audio.play(SOUND_EVENTS.bossWarning);
  introduce();

  return {
    update() {
      if (ace.fighter.alive) ace.update();
    },
    onRivalDefeat(fallen) {
      if (fallen === ace.fighter) {
        ace.dismiss();
        return;
      }
      if (!ace.fighter.alive || partners.some(({ alive }) => alive)) return;
      cinematics.play({
        pokemon: acePokemon,
        moment: MOMENTS.rage,
        line: lines.rage,
        onDone: enrage,
      });
    },
  };
}
