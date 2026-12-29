import { PNG } from 'pngjs';

const CHANNELS = 4;
const ALPHA = 3;
const OPAQUE = 255;
const VISIBLE_FROM = 128;
const ICON = { size: 30, content: 26 };

function visibleBounds({ width, height, data }) {
  const visible = Array.from({ length: width * height }, (unused, index) => index).filter(
    (index) => data[index * CHANNELS + ALPHA] >= VISIBLE_FROM,
  );
  const columns = visible.map((index) => index % width);
  const rows = visible.map((index) => Math.floor(index / width));
  const span = (values) =>
    values.reduce(
      ([low, high], value) => [Math.min(low, value), Math.max(high, value)],
      [Infinity, -Infinity],
    );
  const [left, right] = span(columns);
  const [top, bottom] = span(rows);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function averageColor({ width, data }, { left, top, right, bottom }) {
  const total = [0, 0, 0, 0];
  let count = 0;
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const start = (y * width + x) * CHANNELS;
      const alpha = data[start + ALPHA];
      for (let channel = 0; channel < ALPHA; channel += 1)
        total[channel] += data[start + channel] * alpha;
      total[ALPHA] += alpha;
      count += 1;
    }
  }
  if (total[ALPHA] / count < VISIBLE_FROM) return [0, 0, 0, 0];
  return [...total.slice(0, ALPHA).map((sum) => Math.round(sum / total[ALPHA])), OPAQUE];
}

export function shrinkSprite(file) {
  const source = PNG.sync.read(file);
  if (source.width <= ICON.size && source.height <= ICON.size) return file;
  const bounds = visibleBounds(source);
  const scale = Math.max(bounds.width, bounds.height) / ICON.content;
  const columns = Math.round(bounds.width / scale);
  const rows = Math.round(bounds.height / scale);
  const offset = { x: (ICON.size - columns) >> 1, y: (ICON.size - rows) >> 1 };
  const icon = new PNG({ width: ICON.size, height: ICON.size });
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const area = {
        left: bounds.left + Math.floor(column * scale),
        top: bounds.top + Math.floor(row * scale),
        right: Math.min(source.width, bounds.left + Math.ceil((column + 1) * scale)),
        bottom: Math.min(source.height, bounds.top + Math.ceil((row + 1) * scale)),
      };
      const target = ((row + offset.y) * ICON.size + column + offset.x) * CHANNELS;
      icon.data.set(averageColor(source, area), target);
    }
  }
  return PNG.sync.write(icon);
}
