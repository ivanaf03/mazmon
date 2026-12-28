import { spareCombatant } from '../../core/combat/combatant.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { calmLeader, duelRounds } from '../../core/run/duel.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { ELITE_MOMENTS } from '../boss/cinematic/stagings.js';
import { centerPosition } from '../rooms/placement.js';
import { createAlpha } from './alpha.js';
import { createEliteIntro } from './eliteIntro.js';
import { arrivalPositions } from './roomSpawns.js';

const LAST_HEALTH = 1;

function rivalPositions({ balance, spawnContext, squad }, newcomers) {
  if (newcomers.length === 1) return [centerPosition(spawnContext.room, balance.actor.feet)];
  return arrivalPositions(spawnContext, { wave: newcomers, player: squad.fighter });
}

export function createDuel(scene, context) {
  const { rivals, squad, balance, text, audio, effects, combat, attacks, fighters } = context;
  const { now, vanish, banterRoll, color, onRound, onEnd } = context;
  const { mercyMs, multipliers, rounds } = balance.specialRooms.dojo;
  const { level } = squad.fighter.combatant;
  const intro = createEliteIntro(scene, {
    moment: ELITE_MOMENTS.master,
    lines: text.run.dojo.masterLines,
    roll: banterRoll,
  });
  let pendingRounds = duelRounds(rivals, rounds);
  let alphas = [];
  let isOver = false;
  let hasLost = false;

  const standing = () => alphas.filter(({ fighter }) => fighter.alive);

  const stopListening = combat.events.on(COMBAT_EVENTS.hurt, ({ target }) => {
    if (target !== squad.fighter || target.combatant.health.current > LAST_HEALTH) return;
    const isSpared = target.combatant.health.minimum === LAST_HEALTH;
    if (!isSpared) target.combatant = spareCombatant(target.combatant);
    else if (standing().length > 0) hasLost = true;
  });

  function startRound() {
    const [newcomers, ...later] = pendingRounds;
    pendingRounds = later;
    const positions = rivalPositions(context, newcomers);
    alphas = newcomers.map((pokemon, row) =>
      createAlpha(scene, context, {
        pokemon,
        level,
        multipliers,
        traits: { isRival: true },
        position: positions[row],
        row,
      }),
    );
    alphas.forEach(({ fighter }) => effects.reward(fighter.actor, color));
    audio.play(SOUND_EVENTS.bossWarning);
    intro.play(newcomers, () => onRound(newcomers));
  }

  function close(hasWon) {
    isOver = true;
    stopListening();
    squad.setDueling(false);
    onEnd(hasWon);
  }

  function surrender() {
    for (const { fighter, dismiss } of standing()) {
      fighters.remove(fighter);
      attacks.clearFrom(fighter);
      vanish(fighter);
      dismiss();
    }
    squad.apply((team) => calmLeader(team, now() + mercyMs));
    close(false);
  }

  squad.setDueling(true);
  startRound();

  return {
    update() {
      if (isOver) return;
      standing().forEach((alpha) => alpha.update());
      if (hasLost) surrender();
    },
    onRivalDefeat(fallen) {
      alphas.find(({ fighter }) => fighter === fallen).dismiss();
      if (standing().length > 0) return;
      hasLost = false;
      if (pendingRounds.length === 0) close(true);
    },
    callNextRound() {
      if (pendingRounds.length === 0) return false;
      startRound();
      return true;
    },
  };
}
