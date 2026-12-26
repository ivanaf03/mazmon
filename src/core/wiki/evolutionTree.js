function originOf(pokemon, getPokemon) {
  let origin = pokemon;
  while (origin.evolvesFrom !== null) origin = getPokemon(origin.evolvesFrom);
  return origin;
}

function average(first, last) {
  return (first + last) / 2;
}

function placeBranch(pokemon, { stage, firstRow }, getPokemon) {
  const nodes = [];
  const links = [];
  const childRows = [];
  let nextRow = firstRow;
  for (const { id, types } of pokemon.evolutions) {
    const branch = placeBranch(getPokemon(id), { stage: stage + 1, firstRow: nextRow }, getPokemon);
    nodes.push(...branch.nodes);
    links.push({ from: pokemon.id, to: id, types }, ...branch.links);
    childRows.push(branch.row);
    nextRow = branch.nextRow;
  }
  const isLeaf = childRows.length === 0;
  const row = isLeaf ? firstRow : average(childRows[0], childRows.at(-1));
  return {
    nodes: [{ id: pokemon.id, stage, row, isLeaf }, ...nodes],
    links,
    row,
    nextRow: isLeaf ? firstRow + 1 : nextRow,
  };
}

export function evolutionTree(pokemon, getPokemon) {
  const origin = originOf(pokemon, getPokemon);
  const { nodes, links, nextRow } = placeBranch(origin, { stage: 0, firstRow: 0 }, getPokemon);
  return {
    nodes,
    links,
    rows: nextRow,
    stages: 1 + Math.max(...nodes.map(({ stage }) => stage)),
  };
}
