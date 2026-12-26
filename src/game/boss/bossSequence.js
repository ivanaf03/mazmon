import { createBossEncounter } from './bossEncounter.js';

export function createBossSequence(scene, { opponents, onIntro, ...context }) {
  const waiting = [...opponents];
  let encounter = null;

  function startNext() {
    if (!context.squad.fighter.alive) return;
    encounter = createBossEncounter(scene, { ...context, opponent: waiting.shift() });
    onIntro(true);
    encounter.start(() => onIntro(false));
  }

  return {
    startNext,
    hasMore: () => waiting.length > 0,
    defeatCurrent(onAllDefeated) {
      encounter.defeat(() => {
        if (waiting.length === 0) onAllDefeated();
        else scene.time.delayedCall(context.balance.boss.nextBossDelayMs, startNext);
      });
    },
    triumph: (onDone) => encounter.triumph(onDone),
    isFighting: () => encounter.isFighting(),
    update: (delta) => encounter.update(delta),
    end: () => encounter.end(),
  };
}
