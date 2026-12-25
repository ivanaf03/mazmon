import { enemyBehavior } from '../actors/behaviors/enemyBehavior.js';
import { playerControl } from '../actors/behaviors/playerControl.js';
import { ENEMY_ROLES } from '../../core/rooms/enemyPlacement.js';
import { enemyPositions, entryPosition } from '../rooms/placement.js';
import { PLAYER_COOLDOWN_MULTIPLIER, playerTraits } from '../run/squad.js';
import { spawnFighter } from './spawn.js';

function fighterContext(context) {
  const { balance, pokedex, fighters, looks } = context;
  return { balance, pokedex, fighters, looks };
}

function spawnPlayer(scene, context) {
  const { balance, visit, room, layout, controls, camera, entrySide } = context;
  const spec = {
    ...playerTraits(balance),
    pokemon: visit.player,
    position: entryPosition(room, {
      layout,
      sides: visit.sides,
      feet: balance.actor.feet,
      entrySide,
    }),
    behaviorFor: () => playerControl(controls, camera),
    cooldownMultiplier: PLAYER_COOLDOWN_MULTIPLIER,
  };
  const player = spawnFighter(scene, spec, fighterContext(context));
  player.actor.setCollideWorldBounds(true);
  room.collideWith(player.actor);
  return player;
}

function enemySpec(context, { position, pokemon }, target) {
  const { enemy, actor } = context.balance;
  const config = { ...enemy, hurtRadius: actor.hurtRadius, navigator: context.navigator };
  return {
    pokemon,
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

function roleOf(pokemon, { pokedex, balance }) {
  const [firstType] = pokemon.types;
  const range = pokedex.attackForType(firstType).range;
  return range > balance.enemy.meleeRange ? ENEMY_ROLES.ranged : ENEMY_ROLES.melee;
}

function spawnEnemies(scene, context, player) {
  const { balance, room, layout, visit, roll, entrySide } = context;
  const placement = {
    layout,
    sides: visit.sides,
    entrySide,
    roles: visit.enemies.map((pokemon) => roleOf(pokemon, context)),
    rules: balance.enemy.placement,
    feet: balance.actor.feet,
  };
  const enemies = enemyPositions(room, placement, roll).map((position, index) => {
    const spec = enemySpec(context, { position, pokemon: visit.enemies[index] }, player);
    return spawnFighter(scene, spec, fighterContext(context));
  });
  const enemyActors = scene.add.group(enemies.map((fighter) => fighter.actor));
  enemies.forEach((fighter) => fighter.actor.setCollideWorldBounds(true));
  room.collideWith(enemyActors);
  scene.physics.add.collider(enemyActors);
  scene.physics.add.collider(player.actor, enemyActors, (playerActor, enemyActor) =>
    context.onContact(
      context.fighters.get(enemyActor.fighterId),
      context.fighters.get(playerActor.fighterId),
    ),
  );
  return enemies;
}

export function spawnRoomFighters(scene, context) {
  const player = spawnPlayer(scene, context);
  const enemies = spawnEnemies(scene, context, player);
  return { player, enemies };
}
