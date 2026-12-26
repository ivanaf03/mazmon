import { healCombatant } from '../../core/combat/combatant.js';
import { FILLS } from '../ui/theme.js';

const SHELL_DEPTH_OFFSET = 1;

export function createCocoon(scene, { boss, combat, effects, rules }) {
  const { shell: look, exposedEffect } = rules;
  const silk = scene.add
    .ellipse(boss.actor.x, boss.actor.y, look.width, look.height)
    .setVisible(false);
  let state = null;

  function drop() {
    state = null;
    boss.shell = null;
    silk.setVisible(false);
  }

  function breakOpen() {
    const { onBroken, color } = state;
    drop();
    effects.defeat(boss.actor, color);
    combat.afflict(boss, boss, [exposedEffect]);
    onBroken();
  }

  function absorb(amount) {
    state.health -= amount;
    if (state.health <= 0) breakOpen();
    return 0;
  }

  function hatch() {
    const amount = Math.round(boss.combatant.health.max * state.healRatio);
    boss.combatant = healCombatant(boss.combatant, amount);
    effects.heal(boss.actor);
    drop();
  }

  function raise({ shellRatio, healRatio, holdMs }, { color, onBroken }) {
    const total = Math.round(boss.combatant.health.max * shellRatio);
    state = { health: total, total, healRatio, remainingMs: holdMs, color, onBroken };
    boss.shell = { absorb };
    silk
      .setFillStyle(FILLS.silk, look.alpha)
      .setStrokeStyle(look.lineWidth, color)
      .setVisible(true);
  }

  function update(delta) {
    if (!state) return;
    state.remainingMs -= delta;
    silk
      .setPosition(boss.actor.x, boss.actor.y)
      .setDepth(boss.actor.depth + SHELL_DEPTH_OFFSET)
      .setAlpha(look.weakAlpha + (1 - look.weakAlpha) * (state.health / state.total));
    if (state.remainingMs <= 0) hatch();
  }

  return { raise, update, drop, destroy: () => silk.destroy() };
}
