const ASSETS_ROOT = 'assets/';

export function biomeTextureKey(environment) {
  return `biome-${environment.id}`;
}

export function queueBiomeTiles(load, environments, tileSize) {
  environments.forEach((environment) =>
    load.spritesheet(biomeTextureKey(environment), `${ASSETS_ROOT}${environment.tileset}`, {
      frameWidth: tileSize,
      frameHeight: tileSize,
    }),
  );
}
