const ASSETS_ROOT = 'assets/';

export function biomeTextureKey(environment) {
  return `biome-${environment.id}`;
}

export function queueBiomeTiles(scene, environments, tileSize) {
  environments.forEach((environment) => {
    const key = biomeTextureKey(environment);
    if (scene.textures.exists(key)) return;
    scene.load.spritesheet(key, `${ASSETS_ROOT}${environment.tileset}`, {
      frameWidth: tileSize,
      frameHeight: tileSize,
    });
  });
}
