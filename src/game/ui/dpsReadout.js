import { createDpsMeter, readDps, recordDamage } from '../../core/combat/dpsMeter.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { fillTemplate } from './format.js';
import { TEXT_STYLES } from './theme.js';

const HUD_DEPTH = 2000;
const TOP_RIGHT = [1, 0];

export function createDpsReadout(scene, { events, position, template, windowMs }) {
  let meter = createDpsMeter(windowMs);
  const label = scene.add
    .text(position.x, position.y, '', TEXT_STYLES.plate)
    .setOrigin(...TOP_RIGHT)
    .setDepth(HUD_DEPTH);

  events.on(COMBAT_EVENTS.hurt, ({ target, amount }) => {
    if (target.team === 'enemy') meter = recordDamage(meter, amount, scene.time.now);
  });

  function update(now) {
    const { recent, average, total } = readDps(meter, now);
    label.setText(
      fillTemplate(template, {
        recent: Math.round(recent),
        average: Math.round(average),
        total,
      }),
    );
  }

  return { update };
}
