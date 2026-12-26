import { adaptStatusForBoss, createBossCombatant } from '../../core/combat/boss/bossStats.js';
import { namedSpawnPosition } from '../rooms/placement.js';
import { nobodyDashes } from '../combat/roomSpawns.js';
import { spawnFighter } from '../combat/spawn.js';
import { arenaOf, clampToArena, pointAwayFrom, shiftArena } from '../../core/combat/boss/arena.js';
import { distanceBetween } from '../../core/combat/geometry.js';
import { createDodge } from '../actors/behaviors/dodge.js';
import { bossBehavior } from './bossBehavior.js';

function startingHealth(combatant, { startInSecondPhase, threshold }) {
  if (!startInSecondPhase) return combatant;
  const current = Math.floor(combatant.health.max * threshold);
  return { ...combatant, health: { ...combatant.health, current } };
}

function sharedPoint({ balance, room, layout, player, roll }, arena) {
  const { playerDistance, attempts } = balance.boss.teleport;
  const { x, y } = player.actor;
  const usual = namedSpawnPosition(room, {
    name: layout.spawnNames.boss,
    feet: balance.actor.feet,
  });
  if (distanceBetween(usual, { x, y }) >= playerDistance) return usual;
  return pointAwayFrom({ avoid: { x, y }, minimumDistance: playerDistance, arena, attempts }, roll);
}

function seatedPoint(context) {
  const { balance, room, seat } = context;
  const { arenaMargin, pair } = balance.boss;
  const arena = shiftArena(arenaOf(room.model, arenaMargin), room.toWorld({ x: 0, y: 0 }));
  const { x, y } = sharedPoint(context, arena);
  const fromMiddle = seat.index - (seat.count - 1) / 2;
  return clampToArena({ x: x + fromMiddle * 2 * pair.spawnOffset, y }, arena);
}

function createBossDodge({ balance, navigator, senses }) {
  const { tactics } = balance.enemy;
  const { lookahead } = tactics;
  return createDodge({
    rules: { lookahead, ...tactics.dodge, ...balance.boss.tactics.dodge },
    senses,
    navigator,
    hurtRadius: balance.actor.hurtRadius,
  });
}

function bossSpec(opponent, context) {
  const { balance, player } = context;
  const rules = balance.boss;
  return {
    pokemon: opponent.pokemon,
    level: opponent.level,
    team: 'enemy',
    position: seatedPoint(context),
    behaviorFor: () => bossBehavior(player.actor, rules.roam, createBossDodge(context)),
    knockback: null,
    aimsLive: false,
    warns: false,
    shakesCamera: false,
    isBoss: true,
    adaptStatus: (effect) => adaptStatusForBoss(effect, rules.statusResistance),
  };
}

export function spawnBoss(scene, context) {
  const { opponent, balance, fighters, room, player, onContact } = context;
  const { pokemon, level, tuning } = opponent;
  const boss = spawnFighter(scene, bossSpec(opponent, context), {
    ...context,
    hazard: room.hazard,
  });
  const combatant = createBossCombatant(
    pokemon,
    { level, healthMultiplier: tuning.healthMultiplier },
    balance.formulas,
  );
  boss.combatant = startingHealth(combatant, {
    startInSecondPhase: Boolean(opponent.startInSecondPhase),
    threshold: balance.boss.phaseThreshold,
  });
  boss.actor.setCollideWorldBounds(true).setPushable(false);
  room.collideWith(boss.actor);
  context.terrain.settle(boss.actor);
  const touch = (playerActor) => onContact(boss, fighters.get(playerActor.fighterId));
  scene.physics.add.collider(player.actor, boss.actor, touch, nobodyDashes);
  return boss;
}
