const CHANNELS = 4;
const ALPHA = 3;
const OPAQUE = 128;
const PIXELS_SUFFIX = '-pixels';

export function readTilesetPixels(scene, textureKey, tileSize) {
  const source = scene.textures.get(textureKey).getSourceImage();
  const key = `${textureKey}${PIXELS_SUFFIX}`;
  const canvas = scene.textures.createCanvas(key, source.width, source.height);
  canvas.draw(0, 0, source);
  const { data } = canvas.getContext().getImageData(0, 0, source.width, source.height);
  scene.textures.remove(key);
  return { data, width: source.width, columns: source.width / tileSize, tileSize };
}

export function pixelIndex(pixels, piece, localX, localY) {
  const { columns, tileSize, width } = pixels;
  const x = (piece % columns) * tileSize + localX;
  const y = Math.floor(piece / columns) * tileSize + localY;
  return (y * width + x) * CHANNELS;
}

export function isOpaqueAt(pixels, index) {
  return pixels.data[index + ALPHA] >= OPAQUE;
}

export function averageColor(pixels, pieces) {
  const total = [0, 0, 0];
  let count = 0;
  for (const piece of pieces) {
    for (let y = 0; y < pixels.tileSize; y += 1) {
      for (let x = 0; x < pixels.tileSize; x += 1) {
        const index = pixelIndex(pixels, piece, x, y);
        if (!isOpaqueAt(pixels, index)) continue;
        total.forEach((unused, channel) => (total[channel] += pixels.data[index + channel]));
        count += 1;
      }
    }
  }
  return total.map((sum) => Math.round(sum / Math.max(1, count)));
}

export function shadeColor(color, factor) {
  return color.map((channel) => Math.min(255, Math.round(channel * factor)));
}

export function toHex([red, green, blue]) {
  return (red << 16) | (green << 8) | blue;
}

export function toRgb(color) {
  return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
}
