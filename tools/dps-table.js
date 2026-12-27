import { balance } from '../src/content/balance.js';
import { attackDps } from './dungeon/attackDps.js';
import { loadAttacks } from './dungeon/content.js';

const PERCENT = 100;
const DECIMALS = 1;

function exemptionOf(attack) {
  const { slowSpeed, shortRange } = balance.dpsCheck;
  if (attack.settings.speed !== undefined && attack.settings.speed < slowSpeed) return 'slow';
  if (attack.range < shortRange) return 'short range';
  return '';
}

function buildRows(attacks) {
  const rows = attacks.map((attack) => ({
    attack,
    dps: attackDps(attack, balance.dpsCheck.attacker),
    exemption: exemptionOf(attack),
  }));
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
  console.log(
    'Attack rating 50 at level 1, neutral matchup, every hit lands, statuses at full uptime, combos never dropped.',
  );
}

const table = buildRows(loadAttacks());
printTable(table);
if (table.rows.some((row) => row.over)) process.exitCode = 1;
