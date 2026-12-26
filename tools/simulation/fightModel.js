import { balance } from '../../src/content/balance.js';
import { bossMaxHealth } from '../../src/core/combat/boss/bossStats.js';
import { matchupOf } from '../../src/core/combat/effectiveness.js';
import { defenseFactor, maxHealthAt, rawDamage } from '../../src/core/combat/stats.js';
import { attackDps, damagePerUse } from '../dungeon/attackDps.js';

const MS_PER_SECOND = 1000;

function attackerOf({ pokemon, level }) {
  return { attack: pokemon.stats.attack, level };
}

function capHit(amount, target) {
  return Math.min(amount, target.maxHealth * balance.difficulty.maxHitRatio);
}

function hitsPerSecond(attackers) {
  const { simulation, enemy } = balance;
  const { maxAttackers, pauseMs } = enemy.turns;
  const alternating = attackers / (simulation.attackMs + pauseMs);
  return Math.min(alternating, maxAttackers / simulation.attackMs) * MS_PER_SECOND;
}

export function createFightModel({ attacks, typeChart, patternSets }) {
  const { formulas, typeMultipliers, simulation, boss } = balance;
  const { multipliers: guardianMultipliers } = balance.dungeon.guardians;
  const attackByType = new Map(attacks.map((attack) => [attack.type, attack]));
  const multiplier = (attackType, defender) =>
    typeMultipliers[matchupOf(typeChart, attackType, defender.types)] *
    defenseFactor(defender.stats.defense, formulas);

  function memberDps(member, foe) {
    const options = member.pokemon.types.map(
      (type) =>
        attackDps(attackByType.get(type), attackerOf(member)) * multiplier(type, foe.pokemon),
    );
    const resistance = foe.isGuardian ? guardianMultipliers.defense : 1;
    return (Math.max(...options) * simulation.aimEfficiency) / resistance;
  }

  function enemyHit(foe, target) {
    const attack = attackByType.get(foe.pokemon.types[0]);
    const amount = damagePerUse(attack, attackerOf(foe)) * multiplier(attack.type, target.pokemon);
    const strength = foe.isGuardian ? guardianMultipliers.attack : 1;
    return capHit(amount * strength, target) * simulation.enemyHitChance;
  }

  function averagePatternPower(type) {
    const { patterns } = patternSets.find((patternSet) => patternSet.type === type);
    return patterns.reduce((sum, pattern) => sum + pattern.power, 0) / patterns.length;
  }

  function bossDps(foe, target, isPair) {
    const [type] = foe.pokemon.types;
    const scale = boss.powerScale * (isPair ? boss.pair.powerScale : 1);
    const amount = rawDamage(averagePatternPower(type) * scale, attackerOf(foe), formulas);
    const hit = capHit(amount * multiplier(type, target.pokemon), target);
    const cycleMs = simulation.attackMs + boss.phases.first.waitMs * foe.waitMultiplier;
    return (hit * simulation.bossHitChance * MS_PER_SECOND) / cycleMs;
  }

  function creature(pokemon, level) {
    const maxHealth = maxHealthAt(pokemon.stats.health, level, formulas);
    return { pokemon, level, maxHealth, health: maxHealth };
  }

  function incomingDps(foes, target) {
    if (foes[0].isBoss) return foes.reduce((sum, foe) => sum + bossDps(foe, target, foe.isPair), 0);
    const attackers = foes.flatMap((foe) => [foe, ...(foe.escorts ?? [])]);
    const average =
      attackers.reduce((sum, foe) => sum + enemyHit(foe, target), 0) / attackers.length;
    return average * hitsPerSecond(attackers.length);
  }

  return {
    creature,
    guardian(pokemon, level, escorts) {
      const base = creature(pokemon, level);
      const health = base.maxHealth * guardianMultipliers.health;
      return { ...base, health, maxHealth: health, escorts, isGuardian: true };
    },
    boss(pokemon, tuning) {
      const health = bossMaxHealth(pokemon.stats.health, tuning, formulas);
      return { ...creature(pokemon, tuning.level), ...tuning, health, isBoss: true };
    },
    memberDps,
    incomingDps,
  };
}
