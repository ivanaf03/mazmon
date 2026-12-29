import { MACHINE_SIZE } from './machineGeometry.js';
import { VIEW } from '../ui/viewport.js';

const SIDE_WIDTH = 136;
const SIDE_MARGIN = 8;
const PANEL_TOP = 30;
const PANEL_HEIGHT = 182;

export const CAPSULE_LAYOUT = Object.freeze({
  titleY: 2,
  titleWidth: 290,
  machine: { x: (VIEW.width - MACHINE_SIZE.width) / 2, y: PANEL_TOP },
  left: { x: SIDE_MARGIN, y: PANEL_TOP, width: SIDE_WIDTH, height: PANEL_HEIGHT },
  right: {
    x: VIEW.width - SIDE_MARGIN - SIDE_WIDTH,
    y: PANEL_TOP,
    width: SIDE_WIDTH,
    height: PANEL_HEIGHT,
  },
  panelButtonY: 171,
  promptY: 214,
  button: { y: 243, width: 200 },
  footerY: 253,
  reveal: { width: 184, height: 188, y: 34 },
  rarityLabelY: 62,
});
