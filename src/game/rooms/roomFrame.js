import { SIDE_PANEL_WIDTH } from '../ui/theme.js';
import { SCREEN } from '../ui/viewport.js';

export function roomFrameOf(layout) {
  const width = layout.widthInTiles * layout.tileSize;
  const height = layout.heightInTiles * layout.tileSize;
  return {
    x: SIDE_PANEL_WIDTH + (SCREEN.width - SIDE_PANEL_WIDTH - width) / 2,
    y: (SCREEN.height - height) / 2,
    width,
    height,
  };
}
