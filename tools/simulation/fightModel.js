import { balance } from '../../src/content/balance.js';
import { bossMaxHealth } from '../../src/core/combat/boss/bossStats.js';
import { rawDamage } from '../../src/core/combat/damage.js';
import { enemyMaxHealth, playerMaxHealth } from '../../src/core/combat/derivedStats.js';
import { matchupOf } from '../../src/core/combat/effectiveness.js';
import { attackDps } from '../dungeon/attackDps.js';

const MS_PER_SECOND = 1000;
const DEPLETED = 1e-6;

export function createFightModel({ attacks, typeChart }) {
  const { formulas, typeMultipliers, simulation, enemy, boss, guardian, difficulty } = balance;
  const attackByType = new Map(attacks.map((attack) => [attack.type, attack]));
  const multiplier = (attackType, defender) =>
    typeMultipliers[matchupOf(typeChart, attackType, defender.types)];

  function playerDps(pokemon, foe) {
    const options = pokemon.types.map(
      (type) => attackDps(attackByType.get(type), pokemon.stats.attack) * multiplier(type, foe),
    );
    return Math.max(...options) * simulation.aimEfficiency;
  }

  function enemyDps(attacker, target, damageCap) {
    const attack = attackByType.get(attacker.types[0]);
    const rating = Math.min(attacker.stats.attack, damageCap);
    const rawHit = rawDamage(attack.power, rating, formulas);
    const hit = Math.min(
      rawHit,
      playerMaxHealth(target.stats.health, formulas) * difficulty.maxHitRatio,
    );
    const cooldownMs = attack.cooldownMs * enemy.cooldownMultiplier;
    return (
      ((hit * multiplier(attack.type, target) * MS_PER_SECOND) / cooldownMs) * simulation.exposure
    );
  }

  function bossDps(attacker, target) {
    const hit = rawDamage(boss.move.power * boss.damageMultiplier, attacker.stats.attack, formulas);
    const perSecond =
      (hit * multiplier(attacker.types[0], target) * MS_PER_SECOND) / boss.phases.first.waitMs;
    return perSecond * simulation.exposure;
  }

  return {
    member: (pokemon) => ({ pokemon, health: playerMaxHealth(pokemon.stats.health, formulas) }),
    maxHealthOf: (pokemon) => playerMaxHealth(pokemon.stats.health, formulas),
    enemy: (pokemon, damageCap) => ({
      pokemon,
      health: enemyMaxHealth(pokemon.stats.health, formulas),
      dps: (attacker, target) => enemyDps(attacker, target, damageCap),
    }),
    guardian: (pokemon, damageCap) => ({
      pokemon,
      health: enemyMaxHealth(pokemon.stats.health, formulas) * guardian.healthMultiplier,
      dps: (attacker, target) => enemyDps(attacker, target, damageCap),
    }),
    boss: (pokemon, healthMultiplier) => ({
      pokemon,
      health: bossMaxHealth(pokemon.stats.health, healthMultiplier, {
        formulas,
        health: boss.health,
      }),
      dps: bossDps,
    }),
    playerDps,
  };
}

function leaderOf(team) {
  return team.find((member) => member.health > 0) ?? null;
}

function knockOut(leader, team) {
  leader.health = 0;
  return leaderOf(team);
}

export function fightRoom(team, foes, model) {
  const remaining = foes.map((foe) => ({ ...foe }));
  let seconds = 0;
  let damage = 0;
  let leader = leaderOf(team);
  while (remaining.length > 0 && leader) {
    const [target] = remaining;
    const outgoing = model.playerDps(leader.pokemon, target.pokemon);
    const incoming = remaining.reduce((sum, foe) => sum + foe.dps(foe.pokemon, leader.pokemon), 0);
    const step = Math.min(target.health / outgoing, leader.health / incoming);
    seconds += step;
    damage += incoming * step;
    target.health -= outgoing * step;
    leader.health -= incoming * step;
    if (target.health <= DEPLETED) remaining.shift();
    if (leader.health <= DEPLETED) leader = knockOut(leader, team);
  }
  return { seconds, damage, survived: leader !== null };
}

export function healTeam(team, ratio, model) {
  team
    .filter((member) => member.health > 0)
    .forEach((member) => {
      const max = model.maxHealthOf(member.pokemon);
      member.health = Math.min(max, member.health + max * ratio);
    });
}
