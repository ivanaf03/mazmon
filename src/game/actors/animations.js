const LOOPING_ACTIONS = new Set(['idle', 'walk']);
const FALLBACK_ACTIONS = ['attack', 'idle'];
const FOREVER = -1;

export function animationKey(textureKey, action, row) {
  return `${textureKey}-${action}-${row}`;
}

export function resolveAction(sprite, action) {
  return [action, ...FALLBACK_ACTIONS].find((name) => sprite.animations[name]);
}

export function totalDuration(animation) {
  return animation.durations.reduce((sum, duration) => sum + duration, 0);
}

function addFrames(texture, action, animation, row) {
  const { x, y, frameWidth, frameHeight, durations } = animation;
  return durations.map((duration, column) => {
    const name = `${action}-${row}-${column}`;
    if (!texture.has(name)) {
      texture.add(name, 0, x + column * frameWidth, y + row * frameHeight, frameWidth, frameHeight);
    }
    return { key: texture.key, frame: name, duration };
  });
}

function eachAnimation(sprite, callback) {
  for (const [action, animation] of Object.entries(sprite.animations)) {
    for (let row = 0; row < sprite.directions; row += 1) callback(action, animation, row);
  }
}

export function registerAnimations(scene, textureKey, sprite) {
  const texture = scene.textures.get(textureKey);
  eachAnimation(sprite, (action, animation, row) => {
    const key = animationKey(textureKey, action, row);
    if (scene.anims.exists(key)) return;
    const repeat = LOOPING_ACTIONS.has(action) ? FOREVER : 0;
    scene.anims.create({ key, frames: addFrames(texture, action, animation, row), repeat });
  });
}

export function removeAnimations(scene, textureKey, sprite) {
  eachAnimation(sprite, (action, animation, row) => {
    scene.anims.remove(animationKey(textureKey, action, row));
  });
}
