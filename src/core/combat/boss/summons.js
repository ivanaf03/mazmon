const LEGENDARY = 'legendary';

function sharesType(first, second) {
  return first.types.some((type) => second.types.includes(type));
}

export function summonPool(boss, candidates, size) {
  const wild = candidates.filter(
    (candidate) => candidate.id !== boss.id && candidate.rarity !== LEGENDARY,
  );
  const kin = wild.filter((candidate) => sharesType(candidate, boss));
  return (kin.length > 0 ? kin : wild).slice(0, size);
}
