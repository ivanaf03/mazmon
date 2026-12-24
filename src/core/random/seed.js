const SEED_RADIX = 36;
const VALID_SEED = /^[0-9a-z]{1,7}$/i;

export function seedFromTime(milliseconds) {
  return milliseconds >>> 0;
}

export function formatSeed(seed) {
  return seed.toString(SEED_RADIX).toUpperCase();
}

export function parseSeed(text) {
  if (!text || !VALID_SEED.test(text)) return null;
  return Number.parseInt(text, SEED_RADIX) >>> 0;
}
