import { fillTemplate, formatCount, formatPercent } from '../ui/format.js';

const SENTENCE_GAP = ' ';

export function createCapsuleWords(text, { coins, pulses, chances }) {
  const words = text.capsule;
  const price = (count) => formatCount(count, words.price, text);
  const bossLine =
    coins.coinsPerBoss > 0
      ? fillTemplate(words.bossCoins, { price: price(coins.coinsPerBoss) })
      : '';
  const withBosses = (sentence) => [sentence, bossLine].filter(Boolean).join(SENTENCE_GAP);
  const earned = price(coins.perDuplicateAlly);
  const points = words.helpPanel.points;
  return {
    turn: fillTemplate(words.turn, { price: price(coins.capsuleCost) }),
    noCoins: withBosses(fillTemplate(words.noCoins, { price: earned })),
    helpPoints: {
      coin: withBosses(fillTemplate(points.coin, { price: earned })),
      crank: fillTemplate(points.crank, { cost: price(coins.capsuleCost) }),
      lantern: fillTemplate(points.lantern, { pulses }),
      pulse: fillTemplate(points.pulse, {
        legendary: formatPercent(chances.legendary, text),
        common: formatPercent(chances.common, text),
      }),
      collection: points.collection,
      save: points.save,
    },
  };
}
