import { earnCoins } from '../../core/meta/wallet.js';
import { has } from '../../core/run/collection.js';
import { SAVE_KINDS } from '../../core/run/saveFormat.js';
import { availableCoins } from '../../core/meta/wallet.js';
import { HUD_KEYS } from './hudReport.js';
import { COIN_ANCHOR } from '../ui/floorStrip.js';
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

function flyCoin(scene, { from, onLanded }) {
  const coin = scene.add.circle(from.x, from.y, COIN_RADIUS, FILLS.coin).setDepth(COIN_DEPTH);
  scene.tweens.add({
    targets: coin,
    x: COIN_ANCHOR.x,
    y: COIN_ANCHOR.y,
    duration: DURATIONS.slow,
    ease: 'Quad.easeIn',
    onComplete: () => {
      coin.destroy();
      onLanded();
    },
  });
}

export function dropCoins(scene, { saves, effects, amount, from }) {
  const updated = grantCoins(scene, { saves, amount });
  effects.reward(from, FILLS.coin);
  flyCoin(scene, {
    from,
    onLanded: () => scene.registry.set(HUD_KEYS.coins, availableCoins(updated.wallet)),
  });
}

export function dropDuplicateCoin(scene, context) {
  const { pokemon, flow, saves, effects, balance, from, onDropped } = context;
  if (!has(scene.registry.get(COLLECTION_KEY), pokemon.id)) return;
  if (!flow.claimCoin()) return;
  dropCoins(scene, { saves, effects, amount: balance.coins.perDuplicateAlly, from });
  onDropped();
}
