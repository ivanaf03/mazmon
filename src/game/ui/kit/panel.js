import { FILLS, SPACING } from '../theme.js';

const BORDER_WIDTH = 1;
const CORNER_LENGTH = 4;

function drawCorners(graphics, { x, y, width, height }) {
  const right = x + width;
  const bottom = y + height;
  const corners = [
    [x, y, 1, 1],
    [right, y, -1, 1],
    [x, bottom, 1, -1],
    [right, bottom, -1, -1],
  ];
  graphics.lineStyle(BORDER_WIDTH, FILLS.frame);
  corners.forEach(([cornerX, cornerY, alongX, alongY]) => {
    graphics.lineBetween(cornerX, cornerY, cornerX + alongX * CORNER_LENGTH, cornerY);
    graphics.lineBetween(cornerX, cornerY, cornerX, cornerY + alongY * CORNER_LENGTH);
  });
}

export function drawPanel(graphics, area, fill = FILLS.panel) {
  graphics.fillStyle(fill).fillRect(area.x, area.y, area.width, area.height);
  graphics
    .lineStyle(BORDER_WIDTH, FILLS.border)
    .strokeRect(area.x, area.y, area.width, area.height);
  drawCorners(graphics, area);
  return graphics;
}

export function createPanel(scene, area, { fill, depth = 0 } = {}) {
  return drawPanel(scene.add.graphics(), area, fill).setDepth(depth);
}

export function innerArea(area, padding = SPACING.medium) {
  return {
    x: area.x + padding,
    y: area.y + padding,
    width: area.width - padding * 2,
    height: area.height - padding * 2,
  };
}
