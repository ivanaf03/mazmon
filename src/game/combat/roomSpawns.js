import { tileOf } from '../../core/rooms/tiles.js';
import { combatStyleOf } from '../../core/tactics/styles.js';
import { playerControl } from '../actors/behaviors/playerControl.js';
import { tacticalBehavior } from '../actors/behaviors/tacticalBehavior.js';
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

function enemySpec(context, { position, pokemon, level, isGuardian = false, aim = null }, target) {
  const { enemy, actor } = context.balance;
  const style = combatStyleOf(pokemon, context.pokedex.attackForType(pokemon.types[0]), enemy);
  const profile = enemy.styles[style];
  const config = {
    ...enemy,
    profile: {
      ...profile,
      lead: aim?.lead ?? profile.lead,
      hides: profile.hides && !isGuardian,
    },
    tactics: {
      ...enemy.tactics,
      leadMaxDistance: aim?.maxDistance ?? enemy.tactics.leadMaxDistance,
    },
    hurtRadius: actor.hurtRadius,
    navigator: context.navigator,
    senses: context.senses,
  };
  return {
    style,
    pokemon,
    level,
    team: 'enemy',
    position,
    behaviorFor: (slots) => tacticalBehavior(target.actor, slots, config),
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

export function createEnemyGroup(scene, context, player) {
  const { room } = context;
  const enemyActors = scene.add.group();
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

export function wavePositions(context, { wave, playerTile, moment }) {
  const { balance, room, layout, roll, roleOf } = context;
  const placement = {
    layout,
    playerTile,
    moment,
    roles: wave.map(roleOf),
    rules: balance.enemy.placement,
    formations: balance.dungeon.encounters.formations,
    feet: balance.actor.feet,
  };
  return enemyPositions(room, placement, roll);
}

export function arrivalPositions(context, { wave, player }) {
  const { room } = context;
  const playerTile = tileOf(room.model, room.toLocal(player.actor.body.center));
  return wavePositions(context, { wave, playerTile, moment: 'later' });
}

export function spawnEnemy(scene, context, { position, pokemon, level, traits = {} }, player) {
  const { isGuardian, aim, ...ownTraits } = traits;
  const spec = {
    ...enemySpec(context, { position, pokemon, level, isGuardian, aim }, player),
    ...ownTraits,
    isGuardian,
  };
  const enemy = spawnFighter(scene, spec, fighterContext(context));
  enemy.actor.setCollideWorldBounds(true);
  return enemy;
}

export function spawnWave(scene, context, { wave, positions, player, group }) {
  const { level } = context.visit;
  const enemies = positions.map((position, index) =>
    spawnEnemy(scene, context, { position, pokemon: wave[index], level }, player),
  );
  enemies.forEach(({ actor }) => group.add(actor));
  return enemies;
}

export function spawnRoomFighters(scene, context) {
  const player = spawnPlayer(scene, context);
  const [firstWave = []] = context.visit.waves;
  const playerTile = entryTileOf({ ...context, sides: context.visit.sides });
  const positions = wavePositions(context, { wave: firstWave, playerTile, moment: 'first' });
  const group = createEnemyGroup(scene, context, player);
  spawnWave(scene, context, { wave: firstWave, positions, player, group });
  return { player, group };
}
