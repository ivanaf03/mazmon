import { adaptStatusForBoss, createBossCombatant } from '../../core/combat/boss/bossStats.js';
import { namedSpawnPosition } from '../rooms/placement.js';
import { spawnFighter } from '../combat/spawn.js';
import { bossBehavior } from './bossBehavior.js';

const BOSS_COOLDOWN_MULTIPLIER = 1;

function startingHealth(combatant, { startInSecondPhase, threshold }) {
  if (!startInSecondPhase) return combatant;
  const current = Math.round(combatant.health.max * threshold);
  return { ...combatant, health: { ...combatant.health, current } };
}

function bossSpec(visit, { balance, room, layout, player }) {
  const rules = balance.boss;
  return {
    pokemon: visit.boss.pokemon,
    team: 'enemy',
    position: namedSpawnPosition(room, { name: layout.spawnNames.boss, feet: balance.actor.feet }),
    behaviorFor: () => bossBehavior(player.actor, rules.roam),
    cooldownMultiplier: BOSS_COOLDOWN_MULTIPLIER,
    knockback: null,
    aimsLive: false,
    warns: false,
    shakesCamera: false,
    isBoss: true,
    adaptStatus: (effect) => adaptStatusForBoss(effect, rules.statusResistance),
  };
}

export function spawnBoss(scene, context) {
  const { visit, balance, pokedex, fighters, looks, room, player, onContact } = context;
  const boss = spawnFighter(scene, bossSpec(visit, context), { balance, pokedex, fighters, looks });
  const combatant = createBossCombatant(visit.boss.pokemon, {
    healthMultiplier: visit.boss.tuning.healthMultiplier,
    formulas: balance.formulas,
    boss: balance.boss,
  });
  const startInSecondPhase = Boolean(visit.boss.startInSecondPhase);
  boss.combatant = startingHealth(combatant, {
    startInSecondPhase,
    threshold: balance.boss.phaseThreshold,
  });
  boss.actor.setCollideWorldBounds(true).setPushable(false);
  room.collideWith(boss.actor);
  scene.physics.add.collider(player.actor, boss.actor, (playerActor) =>
    onContact(boss, fighters.get(playerActor.fighterId)),
  );
  return boss;
}
