import { adaptStatusForBoss, createBossCombatant } from '../../core/combat/boss/bossStats.js';
import { namedSpawnPosition } from '../rooms/placement.js';
import { nobodyDashes } from '../combat/roomSpawns.js';
import { spawnFighter } from '../combat/spawn.js';
import { arenaOf, pointAwayFrom, shiftArena } from '../../core/combat/boss/arena.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { bossBehavior } from './bossBehavior.js';

const BOSS_COOLDOWN_MULTIPLIER = 1;

function startingHealth(combatant, { startInSecondPhase, threshold }) {
  if (!startInSecondPhase) return combatant;
  const current = Math.floor(combatant.health.max * threshold);
  return { ...combatant, health: { ...combatant.health, current } };
}

function spawnPoint({ balance, room, layout, player, roll }) {
  const { teleport, arenaMargin } = balance.boss;
  const { x, y } = player.actor;
  const usual = namedSpawnPosition(room, {
    name: layout.spawnNames.boss,
    feet: balance.actor.feet,
  });
  if (distanceBetween(usual, { x, y }) >= teleport.playerDistance) return usual;
  const arena = shiftArena(arenaOf(room.model, arenaMargin), room.toWorld({ x: 0, y: 0 }));
  const { playerDistance: minimumDistance, attempts } = teleport;
  return pointAwayFrom({ avoid: { x, y }, minimumDistance, arena, attempts }, roll);
}

function bossSpec(opponent, context) {
  const { balance, player } = context;
  const rules = balance.boss;
  return {
    pokemon: opponent.pokemon,
    team: 'enemy',
    position: spawnPoint(context),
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
  const { opponent, balance, pokedex, fighters, looks, room, player, onContact } = context;
  const boss = spawnFighter(scene, bossSpec(opponent, context), {
    balance,
    pokedex,
    fighters,
    looks,
    hazard: room.hazard,
  });
  const combatant = createBossCombatant(opponent.pokemon, {
    healthMultiplier: opponent.tuning.healthMultiplier,
    formulas: balance.formulas,
    boss: balance.boss,
  });
  const startInSecondPhase = Boolean(opponent.startInSecondPhase);
  boss.combatant = startingHealth(combatant, {
    startInSecondPhase,
    threshold: balance.boss.phaseThreshold,
  });
  boss.actor.setCollideWorldBounds(true).setPushable(false);
  room.collideWith(boss.actor);
  context.terrain.settle(boss.actor);
  const touch = (playerActor) => onContact(boss, fighters.get(playerActor.fighterId));
  scene.physics.add.collider(player.actor, boss.actor, touch, nobodyDashes);
  return boss;
}
