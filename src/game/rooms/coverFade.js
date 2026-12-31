const HALF = 2;
const SECOND_MS = 1000;

function hides({ sprite, base }, { x, y }, reach) {
  const isBehind = y < base && y > sprite.y - reach;
  return isBehind && x > sprite.x - reach && x < sprite.x + sprite.width + reach;
}

export function createCoverFade(covers, { alpha, reach, perSecond }) {
  return {
    update(actors, delta) {
      const step = (perSecond * delta) / SECOND_MS;
      covers.forEach((cover) => {
        const isHiding = actors.some((actor) => hides(cover, actor, reach / HALF));
        const { sprite } = cover;
        const next = isHiding
          ? Math.max(alpha, sprite.alpha - step)
          : Math.min(1, sprite.alpha + step);
        if (next !== sprite.alpha) sprite.setAlpha(next);
      });
    },
  };
}
