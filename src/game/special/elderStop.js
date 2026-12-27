import { createCinematics } from '../boss/cinematic/cinematics.js';
import { ELDER_MOMENTS } from '../boss/cinematic/stagings.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

export function createElderStop(scene, context) {
  const { squad, visit, text } = context;
  const { prompt, lines } = text.run.elder;
  const cinematics = createCinematics(scene);
  const host = createHost(scene, context, { color: FILLS.coin, promptText: prompt });

  return {
    update: (actor) => host.update(actor),
    interact() {
      if (!host.isNear(squad.fighter.actor)) return;
      Object.values(ELDER_MOMENTS).forEach((moment) =>
        cinematics.play({ pokemon: visit.host, moment, line: lines[moment] }),
      );
    },
  };
}
