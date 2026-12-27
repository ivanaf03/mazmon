const FULL_TURN = Math.PI * 2;

export function createFallbackDisc(scene, textureKey, { size, color }) {
  const texture = scene.textures.createCanvas(textureKey, size, size);
  const context = texture.getContext();
  context.fillStyle = color;
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2, 0, FULL_TURN);
  context.fill();
  texture.refresh();
}
