function warningFor({ ally, item }, text) {
  if (ally && item) return text.both;
  if (ally) return text.ally;
  return item ? text.item : null;
}

export function createExitGate(exit, { text, pending }) {
  let waiting = false;

  function askBefore(warning) {
    waiting = warning !== null;
    exit.setPrompt(waiting ? `${warning}\n${text.confirm}` : null);
  }

  return {
    isWaiting: () => waiting,
    letsThrough(tile) {
      const isOnExit = tile !== null && tile.x === exit.tile.x && tile.y === exit.tile.y;
      askBefore(isOnExit ? warningFor(pending(), text) : null);
      return isOnExit && !waiting;
    },
  };
}
