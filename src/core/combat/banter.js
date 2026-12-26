export const MOMENTS = Object.freeze({
  intro: 'intro',
  hurt: 'hurt',
  hit: 'hit',
  rage: 'rage',
  weak: 'weak',
  defeat: 'defeat',
  triumph: 'triumph',
});

export const NOTHING_SAID = Object.freeze({ said: Object.freeze([]), quietUntil: 0 });

function staysQuiet(memory, { moment, now }, { chances }, roll) {
  const chance = chances[moment];
  if (chance === undefined) return false;
  return now < memory.quietUntil || roll() >= chance;
}

export function pickLine(memory, { lines, moment, now }, rules, roll) {
  const silence = { memory, line: null };
  if (staysQuiet(memory, { moment, now }, rules, roll)) return silence;
  const fresh = (lines[moment] ?? []).filter((line) => !memory.said.includes(line));
  if (fresh.length === 0) return silence;
  const line = fresh[Math.floor(roll() * fresh.length)];
  return {
    line,
    memory: { said: [...memory.said, line], quietUntil: now + rules.gapMs },
  };
}

export function readingTime(line, { baseMs, perCharacterMs }) {
  return baseMs + line.length * perCharacterMs;
}
