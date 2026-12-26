import { enemyBehavior } from '../actors/behaviors/enemyBehavior.js';
import { playerControl } from '../actors/behaviors/playerControl.js';
import { entryPosition, entryTileOf, enemyPositions } from '../rooms/placement.js';
import { playerTraits } from '../run/squad.js';
import { spawnFighter } from './spawn.js';

function fighterContext(context) {
  return { ...context, hazard: context.room.hazard };
}

function spawnPlayer(scene, context) {
  const { balance, visit, room, layout, controls, camera, entrySide } = context;
  const spec = {
    ...playerTraits(balance),
    pokemon: visit.player,
    level: visit.playerLevel,
    position: entryPosition(room, {
      layout,
      sides: visit.sides,
      feet: balance.actor.feet,
      entrySide,
    }),
    behaviorFor: () => playerControl(controls, camera),
  };
  const player = spawnFighter(scene, spec, fighterContext(context));
  player.actor.setCollideWorldBounds(true);
  room.collideWith(player.actor);
  return player;
}

export function enemySpec(context, { position, pokemon, level }, target) {
  const { enemy, actor } = context.balance;
  const config = { ...enemy, hurtRadius: actor.hurtRadius, navigator: context.navigator };
  return {
    pokemon,
    level,
    team: 'enemy',
    position,
    behaviorFor: (slots) => enemyBehavior(target.actor, slots, config),
    immortal: context.immortal,
    knockback: enemy.knockback,
    aimsLive: false,
    warns: true,
    shakesCamera: false,
  };
}

export function nobodyDashes(first, second) {
  return !first.dashing && !second.dashing;
}

export function connectEnemies(scene, context, { enemies, player }) {
  const { room } = context;
  const enemyActors = scene.add.group(enemies.map((fighter) => fighter.actor));
  enemies.forEach((fighter) => fighter.actor.setCollideWorldBounds(true));
  room.collideWith(enemyActors);
  scene.physics.add.collider(enemyActors);
  const onContact = (playerActor, enemyActor) =>
    context.onContact(
      context.fighters.get(enemyActor.fighterId),
      context.fighters.get(playerActor.fighterId),
    );
  scene.physics.add.collider(player.actor, enemyActors, onContact, nobodyDashes);
  return enemyActors;
}

export function spawnWave(scene, context, { wave, player, playerTile }) {
  const { balance, room, layout, roll, roleOf } = context;
  const placement = {
    layout,
    playerTile,
    roles: wave.map(roleOf),
    rules: balance.enemy.placement,
    feet: balance.actor.feet,
  };
  const enemies = enemyPositions(room, placement, roll).map((position, index) => {
    const { level } = context.visit;
    const spec = enemySpec(context, { position, pokemon: wave[index], level }, player);
    return spawnFighter(scene, spec, fighterContext(context));
  });
  connectEnemies(scene, context, { enemies, player });
  return enemies;
}

export function spawnRoomFighters(scene, context) {
  const player = spawnPlayer(scene, context);
  const [firstWave = []] = context.visit.waves;
  const playerTile = entryTileOf({ ...context, sides: context.visit.sides });
  const enemies = spawnWave(scene, context, { wave: firstWave, player, playerTile });
  return { player, enemies };
}
