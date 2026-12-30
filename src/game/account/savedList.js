import { PIXEL_ICON_SIZE, drawPixelIcon } from '../ui/pixelIcons.js';
import { FILLS, SPACING, TEXT_STYLES } from '../ui/theme.js';

const COLUMNS = 2;
const LAYOUT = { firstRow: 18, rowHeight: 16, indent: 24 };
const ENTRIES = [
  { id: 'pokemon', icon: 'ally', color: FILLS.minimap.markers.ally },
  { id: 'coins', icon: 'coin', color: FILLS.coin },
  { id: 'stats', icon: 'stats', color: FILLS.minimap.markers.lookout },
  { id: 'run', icon: 'save', color: FILLS.minimap.markers.garden },
];

export function createSavedList(scene, { x, y, width, title, labels }) {
  const icons = scene.add.graphics();
  scene.add.text(x + width / 2, y, title, TEXT_STYLES.muted).setOrigin(0.5);
  ENTRIES.forEach(({ id, icon, color }, index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const entryX = x + LAYOUT.indent + (column * width) / COLUMNS;
    const entryY = y + LAYOUT.firstRow + row * LAYOUT.rowHeight;
    drawPixelIcon(icons, icon, { x: entryX, y: entryY - Math.floor(PIXEL_ICON_SIZE / 2), color });
    scene.add
      .text(entryX + PIXEL_ICON_SIZE + SPACING.medium, entryY, labels[id], TEXT_STYLES.body)
      .setOrigin(0, 0.5);
  });
}
