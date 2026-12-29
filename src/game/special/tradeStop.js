import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { fillTemplate } from '../ui/format.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

export const TRADE_SCENE = 'Trade';

export function createTradeStop(scene, context) {
  const { flow, squad, visit, audio, text } = context;
  if (!flow.special.isTradeOpen()) return null;
  const host = createHost(scene, context, {
    color: FILLS.minimap.markers.trade,
    describe: () => fillTemplate(text.run.trade.prompt, { name: visit.host.name }),
  });
  const access = {
    bag: () => flow.bag(),
    offers: flow.special.tradeOffers,
    isUsed: flow.special.isTradeUsed,
    trade: flow.special.trade,
  };

  function onClose() {
    scene.scene.resume();
    if (flow.special.isTradeOpen()) return;
    host.explode();
    audio.play(SOUND_EVENTS.strongHit);
  }

  return {
    update: (actor) => host.update(actor),
    interact() {
      if (!host.isNear(squad.fighter.actor)) return;
      scene.scene.pause();
      scene.scene.launch(TRADE_SCENE, { access, onClose });
    },
  };
}
