import { balance } from '../../src/content/balance.js';
import { bossMaxHealth } from '../../src/core/combat/boss/bossStats.js';
import { rawDamage } from '../../src/core/combat/damage.js';
import { enemyMaxHealth, playerMaxHealth } from '../../src/core/combat/derivedStats.js';
import { matchupOf } from '../../src/core/combat/effectiveness.js';
import { attackDps, damagePerUse } from '../dungeon/attackDps.js';

const MS_PER_SECOND = 1000;
const DEPLETED = 1e-6;

export function createFightModel({ attacks, typeChart, patternSets }) {
  const { formulas, typeMultipliers, simulation, enemy, boss, difficulty } = balance;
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
    const hit = Math.min(
      damagePerUse(attack, rating),
      playerMaxHealth(target.stats.health, formulas) * difficulty.maxHitRatio,
    );
    const cooldownMs = attack.cooldownMs * enemy.cooldownMultiplier;
    return (
      ((hit * multiplier(attack.type, target) * MS_PER_SECOND) / cooldownMs) * simulation.exposure
    );
  }

  function averagePatternPower(type) {
    const { patterns } = patternSets.find((patternSet) => patternSet.type === type);
    return patterns.reduce((sum, pattern) => sum + pattern.power, 0) / patterns.length;
  }

  function bossDpsWith({ waitMultiplier, damageMultiplier }) {
    return (attacker, target) => {
      const [type] = attacker.types;
      const power = averagePatternPower(type) * boss.damageMultiplier * damageMultiplier;
      const hit = rawDamage(power, attacker.stats.attack, formulas) * multiplier(type, target);
      const waitMs = boss.phases.first.waitMs * waitMultiplier;
      return ((hit * MS_PER_SECOND) / waitMs) * simulation.exposure;
    };
  }

  return {
    member: (pokemon) => ({ pokemon, health: playerMaxHealth(pokemon.stats.health, formulas) }),
    maxHealthOf: (pokemon) => playerMaxHealth(pokemon.stats.health, formulas),
    enemy: (pokemon, damageCap) => ({
      pokemon,
      health: enemyMaxHealth(pokemon.stats.health, formulas),
      dps: (attacker, target) => enemyDps(attacker, target, damageCap),
    }),
    boss: (pokemon, tuning) => ({
      pokemon,
      health: bossMaxHealth(pokemon.stats.health, tuning.healthMultiplier, {
        formulas,
        health: boss.health,
      }),
      dps: bossDpsWith(tuning),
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
