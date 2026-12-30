import Phaser from 'phaser';

export function createCombatRules(balance, typeChart) {
  return {
    formulas: balance.formulas,
    typeChart,
    typeMultipliers: balance.typeMultipliers,
    critical: balance.combat.critical,
    minimumDamage: balance.combat.minimumDamage,
    maxHitRatio: balance.difficulty.maxHitRatio,
    maxBurnRatio: balance.difficulty.maxBurnRatio,
  };
}

export function createTypeColors(typeChart) {
  const colors = Object.fromEntries(
    Object.values(typeChart).map((type) => [
      type.id,
      Phaser.Display.Color.HexStringToColor(type.color).color,
    ]),
  );
  return (typeId) => colors[typeId];
}
