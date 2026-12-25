import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { createDpsReadout } from './dpsReadout.js';
import { TEXT_STYLES } from './theme.js';
import { SCREEN } from './viewport.js';

const EDGE_MARGIN = 4;
const DPS_POSITION = { x: SCREEN.width - EDGE_MARGIN, y: 0 };
const HELP_POSITION = { x: SCREEN.width - EDGE_MARGIN, y: SCREEN.height, origin: [1, 1] };

export function createTestRoomInterface(scene, { text, events, windowMs }) {
  const dpsReadout = createDpsReadout(scene, {
    events,
    position: DPS_POSITION,
    template: text.dps,
    windowMs,
  });
  scene.add
    .text(HELP_POSITION.x, HELP_POSITION.y, text.roomHelp, TEXT_STYLES.muted)
    .setOrigin(...HELP_POSITION.origin);
  const stopListening = listenNavigation(scene.input.keyboard, {
    restart: () => scene.scene.restart(),
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
  return dpsReadout;
}
