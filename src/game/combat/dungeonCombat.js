import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { createAttackSystem } from '../attacks/attackSystem.js';
import { connectSoundCues } from '../audio/soundCues.js';
import { createDamageNumbers } from '../effects/damageNumbers.js';
import { createHitFeedback } from '../effects/hitFeedback.js';
import { createStatusTextures } from '../effects/statusIcons.js';
import { FEEDBACK_COLORS } from '../ui/theme.js';
import { createAttackController } from './attackController.js';
import { createCombatRules, createTypeColors } from './combatRules.js';
import { createCombatSystem } from './combatSystem.js';
import { createFighters } from './fighters.js';
import { createHeldCharms } from './heldCharms.js';

function showHurtFeedback(scene, { events, balance, audio, onHurt }) {
  const damageNumbers = createDamageNumbers(scene, balance.feedback.damageNumbers);
  events.on(COMBAT_EVENTS.hurt, damageNumbers.show);
  events.on(COMBAT_EVENTS.hurt, onHurt);
  connectSoundCues(events, audio);
  createStatusTextures(scene, FEEDBACK_COLORS.statuses);
}

export function createDungeonCombat(scene, setup) {
  const {
    balance,
    pokedex,
    effects,
    motifs,
    terrain,
    roll,
    now,
    audio,
    onDefeat,
    onRetreat,
    onHurt,
  } = setup;
  const colorOf = createTypeColors(pokedex.typeChart);
  const fighters = createFighters();
  const parts = { colorOf, fighters };
  parts.attacks = createAttackSystem(scene, {
    visuals: balance.attackVisuals,
    floorVisuals: balance.boss.visuals,
    effects,
    motifs,
    effectRules: balance.effects,
    hurtRadius: balance.actor.hurtRadius,
    terrain,
    colorOf,
    now,
    roll,
    foesOf: (fighter) => fighters.foesOf(fighter),
    strike: (...hit) => parts.combat.strike(...hit),
    hurt: (...hurt) => parts.combat.hurt(...hurt),
    afflict: (...affliction) => parts.combat.afflict(...affliction),
  });
  const charms = createHeldCharms(scene, {
    fighters,
    attacks: parts.attacks,
    now,
    rules: balance.heldCharms,
    hurt: (...hurt) => parts.combat.hurt(...hurt),
    apply: (outcome) => parts.combat.apply(outcome),
  });
  parts.combat = createCombatSystem({
    fighters,
    rules: createCombatRules(balance, pokedex.typeChart),
    roll,
    now,
    feedback: createHitFeedback(scene, { config: balance.feedback, effects, now }),
    effects,
    colorOf,
    attacks: parts.attacks,
    flashes: parts.attacks.flashes,
    floor: parts.attacks.floor,
    visuals: balance.attackVisuals,
    charms,
    charmRules: balance.heldCharms,
    onDefeat,
    onRetreat,
  });
  parts.controller = createAttackController({
    attacks: parts.attacks,
    events: parts.combat.events,
    warningMs: balance.enemy.warningMs,
  });
  showHurtFeedback(scene, { events: parts.combat.events, balance, audio, onHurt });
  return parts;
}
