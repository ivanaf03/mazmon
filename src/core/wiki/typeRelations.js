function typesListing(chart, typeId, listName) {
  return Object.values(chart)
    .filter((other) => other[listName].includes(typeId))
    .map((other) => other.id);
}

export function relationsOf(chart, typeId) {
  const type = chart[typeId];
  if (!type) throw new Error(`Unknown type ${typeId}`);
  return {
    effectiveAgainst: type.strongAgainst,
    resistedBy: type.weakAgainst,
    weakTo: typesListing(chart, typeId, 'strongAgainst'),
    resists: typesListing(chart, typeId, 'weakAgainst'),
  };
}
