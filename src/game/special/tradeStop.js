import { fillTemplate } from '../ui/format.js';
import { FILLS } from '../ui/theme.js';
import { createHost } from './host.js';

export const TRADE_SCENE = 'Trade';

export function createTradeStop(scene, context) {
  const { flow, squad, visit, text } = context;
  const host = createHost(scene, context, {
    color: FILLS.minimap.markers.trade,
    promptText: fillTemplate(text.run.trade.prompt, { name: visit.host.name }),
  });
  const access = {
    bag: () => flow.bag(),
    offers: flow.special.tradeOffers,
    isUsed: flow.special.isTradeUsed,
    trade: flow.special.trade,
  };

  return {
    update: (actor) => host.update(actor),
    interact() {
      if (!host.isNear(squad.fighter.actor)) return;
      scene.scene.pause();
      scene.scene.launch(TRADE_SCENE, { access, onClose: () => scene.scene.resume() });
    },
  };
}
