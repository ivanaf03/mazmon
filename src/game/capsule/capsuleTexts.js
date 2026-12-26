import { PULL_STEPS } from '../../core/meta/pullFlow.js';
import { fillTemplate, formatCount } from '../ui/format.js';

const SENTENCE_GAP = ' ';
const NO_TIP = '';

function helpPointsOf(points, { cost, earned, pulses, withBosses }) {
  return {
    ...points,
    coin: fillTemplate(points.coin, { cost }),
    lantern: fillTemplate(points.lantern, { pulses }),
    earn: withBosses(fillTemplate(points.earn, { price: earned })),
  };
}

function momentsOf({ prompts, tips, buttons }, { cost, noCoinsTip }) {
  const insertLabel = fillTemplate(buttons.insert, { price: cost });
  const running = (prompt) => ({ prompt, tip: NO_TIP, button: buttons.skip });
  return {
    noCoins: { prompt: prompts.noCoins, tip: noCoinsTip, button: insertLabel },
    turning: { prompt: prompts.turning, tip: tips.turn, button: buttons.turn },
    [PULL_STEPS.idle]: { prompt: prompts.insert, tip: tips.insert, button: insertLabel },
    [PULL_STEPS.coin]: running(prompts.inserting),
    [PULL_STEPS.ready]: { prompt: prompts.turn, tip: tips.turn, button: buttons.turn },
    [PULL_STEPS.crank]: running(prompts.crank),
    [PULL_STEPS.drop]: running(prompts.drop),
    [PULL_STEPS.pulse]: running(prompts.pulse),
    [PULL_STEPS.open]: running(prompts.open),
    [PULL_STEPS.reveal]: { prompt: '', tip: NO_TIP, button: buttons.close },
  };
}

export function createCapsuleWords(text, { coins, pulses }) {
  const words = text.capsule;
  const price = (count) => formatCount(count, words.price, text);
  const bossLine =
    coins.coinsPerBoss > 0
      ? fillTemplate(words.bossCoins, { price: price(coins.coinsPerBoss) })
      : '';
  const withBosses = (sentence) => [sentence, bossLine].filter(Boolean).join(SENTENCE_GAP);
  const earned = price(coins.perDuplicateAlly);
  const cost = price(coins.capsuleCost);
  return {
    moments: momentsOf(words, {
      cost,
      noCoinsTip: withBosses(fillTemplate(words.tips.noCoins, { price: earned })),
    }),
    blocked: words.prompts.blocked,
    wrongWay: words.prompts.wrongWay,
    guide: { ...words.guide, coin: fillTemplate(words.guide.coin, { price: cost }) },
    helpPoints: helpPointsOf(words.helpPanel.points, { cost, earned, pulses, withBosses }),
  };
}
