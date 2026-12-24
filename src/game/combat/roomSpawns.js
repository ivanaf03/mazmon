import { enemyBehavior } from '../actors/behaviors/enemyBehavior.js';
import { playerControl } from '../actors/behaviors/playerControl.js';
import { enemyPositions, entryPosition } from '../rooms/placement.js';
import { spawnFighter } from './spawn.js';

function fighterContext(context) {
  const { balance, pokedex, fighters } = context;
  return { balance, pokedex, fighters };
}

function spawnPlayer(scene, context) {
  const { balance, roster, room, layout, sides, controls, camera } = context;
  const spec = {
    pokemon: roster.player,
    team: 'player',
    position: entryPosition(room, { layout, sides, feet: balance.actor.feet }),
    behaviorFor: () => playerControl(controls, camera),
    cooldownMultiplier: 1,
    invulnerabilityMs: balance.player.invulnerabilityMs,
    knockback: balance.player.knockback,
    aimsLive: true,
    warns: false,
    shakesCamera: true,
  };
  const player = spawnFighter(scene, spec, fighterContext(context));
  player.actor.setCollideWorldBounds(true);
  room.collideWith(player.actor);
  return player;
}

function enemySpec(context, position, target) {
  const { enemy, actor } = context.balance;
  const config = { ...enemy, hurtRadius: actor.hurtRadius, navigator: context.navigator };
  return {
    pokemon: context.roster.enemy,
    team: 'enemy',
    position,
    behaviorFor: (slots) => enemyBehavior(target.actor, slots, config),
    cooldownMultiplier: enemy.cooldownMultiplier,
    immortal: context.immortal,
    knockback: enemy.knockback,
    aimsLive: false,
    warns: true,
    shakesCamera: false,
  };
}

function spawnEnemies(scene, context, player) {
  const { balance, room, layout, enemyCount, roll } = context;
  const placement = { layout, count: enemyCount, feet: balance.actor.feet };
  const enemies = enemyPositions(room, placement, roll).map((position) =>
    spawnFighter(scene, enemySpec(context, position, player), fighterContext(context)),
  );
  const enemyActors = scene.add.group(enemies.map((fighter) => fighter.actor));
  enemies.forEach((fighter) => fighter.actor.setCollideWorldBounds(true));
  room.collideWith(enemyActors);
  scene.physics.add.collider(enemyActors);
  scene.physics.add.collider(player.actor, enemyActors, (playerActor, enemyActor) =>
    context.onContact(context.fighters.get(enemyActor.fighterId), player),
  );
  return enemies;
}

export function spawnRoomFighters(scene, context) {
  const player = spawnPlayer(scene, context);
  const enemies = spawnEnemies(scene, context, player);
  return { player, enemies };
}
