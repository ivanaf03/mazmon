import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { attackSchema } from '../src/content/attackSchema.js';
import { balance } from '../src/content/balance.js';
import { rawDamage } from '../src/core/combat/damage.js';

const ATTACKS_FOLDER = fileURLToPath(new URL('../src/content/attacks/', import.meta.url));
const MS_PER_SECOND = 1000;
const PERCENT = 100;
const DECIMALS = 1;
const SINGLE_HIT = 1;

function loadAttacks() {
  return readdirSync(ATTACKS_FOLDER)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const data = JSON.parse(readFileSync(join(ATTACKS_FOLDER, file), 'utf8'));
      const result = attackSchema.safeParse(data);
      if (!result.success) throw new Error(`${file}: ${result.error.message}`);
      return result.data;
    });
}

const HITS_PER_USE = {
  projectile: (attack) => attack.settings.count,
  stream: (attack) => attack.settings.droplets,
};

function hitsPerUse(attack) {
  return HITS_PER_USE[attack.shape]?.(attack) ?? SINGLE_HIT;
}

function criticalFactor(attack) {
  const { chance, multiplier } = balance.combat.critical;
  return 1 + (attack.critChance ?? chance) * (multiplier - 1);
}

function statusDps(attack) {
  return attack.effects
    .filter((effect) => effect.tickMs)
    .reduce((sum, effect) => sum + (effect.power * MS_PER_SECOND) / effect.tickMs, 0);
}

function zoneDamagePerUse(attack) {
  const zone = attack.settings.zone;
  if (!zone) return 0;
  return Math.floor(zone.durationMs / zone.tickMs) * zone.power;
}

function dpsOf(attack) {
  const hit = rawDamage(attack.power, balance.dpsCheck.attackRating, balance.formulas);
  const perUse = hit * hitsPerUse(attack) * criticalFactor(attack) + zoneDamagePerUse(attack);
  return (perUse * MS_PER_SECOND) / attack.cooldownMs + statusDps(attack);
}

function exemptionOf(attack) {
  const { slowSpeed, shortRange } = balance.dpsCheck;
  if (attack.settings.speed !== undefined && attack.settings.speed < slowSpeed) return 'slow';
  if (attack.range < shortRange) return 'short range';
  return '';
}

function buildRows(attacks) {
  const rows = attacks.map((attack) => ({ attack, dps: dpsOf(attack), exemption: exemptionOf(attack) }));
  const average = rows.reduce((sum, row) => sum + row.dps, 0) / rows.length;
  const limit = average * (1 + balance.dpsCheck.tolerance);
  return {
    average,
    limit,
    rows: rows
      .map((row) => ({ ...row, versus: (row.dps / average - 1) * PERCENT }))
      .map((row) => ({ ...row, over: row.dps > limit && !row.exemption }))
      .sort((first, second) => second.dps - first.dps),
  };
}

function printTable({ average, limit, rows }) {
  console.table(
    rows.map(({ attack, dps, versus, exemption, over }) => ({
      move: attack.name,
      type: attack.type,
      shape: attack.shape,
      dps: Number(dps.toFixed(DECIMALS)),
      'vs average %': Number(versus.toFixed(DECIMALS)),
      exempt: exemption,
      status: over ? 'OVER LIMIT' : 'ok',
    })),
  );
  console.log(`Average ${average.toFixed(DECIMALS)} DPS, limit ${limit.toFixed(DECIMALS)} DPS`);
  console.log('Attack rating 50, neutral matchup, every hit lands, statuses at full uptime.');
}

const table = buildRows(loadAttacks());
printTable(table);
if (table.rows.some((row) => row.over)) process.exitCode = 1;
