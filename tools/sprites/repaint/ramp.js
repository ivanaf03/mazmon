const LIGHT = [255, 246, 220];
const SHADOW = [26, 14, 52];
const BRIGHTEST = 255;

const STEPS = {
  shine: { gain: 1.55, toward: LIGHT, amount: 0.3 },
  light: { gain: 1.28, toward: LIGHT, amount: 0.12 },
  dark: { gain: 0.76, toward: SHADOW, amount: 0.12 },
  deep: { gain: 0.56, toward: SHADOW, amount: 0.22 },
  line: { gain: 0.36, toward: SHADOW, amount: 0.3 },
};

export function shadeOf(color, step) {
  const { gain, toward, amount } = STEPS[step];
  const channels = [...Buffer.from(color, 'hex')].map((channel, index) => {
    const lit = Math.min(BRIGHTEST, channel * gain);
    return Math.round(lit + (toward[index] - lit) * amount);
  });
  return Buffer.from(channels).toString('hex');
}
