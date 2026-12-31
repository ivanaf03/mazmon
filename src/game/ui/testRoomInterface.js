import Phaser from 'phaser';
import { listenGameKeys } from '../../platform/input.js';
import { createDpsReadout } from './dpsReadout.js';
import { DEPTHS, TEXT_STYLES } from './theme.js';
import { SCREEN } from './viewport.js';

const EDGE_MARGIN = 4;
const DPS_POSITION = { x: SCREEN.width - EDGE_MARGIN, y: 0 };
const HELP_POSITION = { x: 3, y: 16 };

export function createTestRoomInterface(scene, { text, events, windowMs }) {
  const dpsReadout = createDpsReadout(scene, {
    events,
    position: DPS_POSITION,
    template: text.dps,
    windowMs,
  });
  scene.add
    .text(HELP_POSITION.x, HELP_POSITION.y, text.roomHelp, TEXT_STYLES.muted)
    .setDepth(DEPTHS.interface);
  const stopListening = listenGameKeys(scene.input.keyboard, {
    restart: () => scene.scene.restart(),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
  return dpsReadout;
}
