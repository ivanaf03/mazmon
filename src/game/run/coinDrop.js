import { earnCoins } from '../../core/meta/wallet.js';
import { has } from '../../core/run/collection.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { HUD_KEYS } from './hudReport.js';
import { coinAnchor } from '../ui/floorBadge.js';
import { DURATIONS, FILLS } from '../ui/theme.js';

const COLLECTION_KEY = 'collection';
const COIN_RADIUS = 3;
const COIN_DEPTH = 2100;

export function grantCoins(scene, { saves, amount }) {
  if (amount <= 0) return null;
  const collection = scene.registry.get(COLLECTION_KEY);
  const updated = { ...collection, wallet: earnCoins(collection.wallet, amount) };
  saves.save(SAVE_KINDS.collection, updated);
  scene.registry.set(COLLECTION_KEY, updated);
  return updated;
}

function flyCoin(scene, { from, layout, grid, onLanded }) {
  const target = coinAnchor(layout, grid);
  const coin = scene.add.circle(from.x, from.y, COIN_RADIUS, FILLS.coin).setDepth(COIN_DEPTH);
  scene.tweens.add({
    targets: coin,
    x: target.x,
    y: target.y,
    duration: DURATIONS.slow,
    ease: 'Quad.easeIn',
    onComplete: () => {
      coin.destroy();
      onLanded();
    },
  });
}

export function dropDuplicateCoin(scene, context) {
  const { pokemon, flow, saves, balance, from, layout, grid, onDropped } = context;
  if (!has(scene.registry.get(COLLECTION_KEY), pokemon.id)) return;
  if (!flow.claimCoin()) return;
  const updated = grantCoins(scene, { saves, amount: balance.coins.perDuplicateAlly });
  onDropped();
  context.effects.reward(from, FILLS.coin);
  flyCoin(scene, {
    from,
    layout,
    grid,
    onLanded: () => scene.registry.set(HUD_KEYS.coins, availableCoins(updated.wallet)),
  });
}
