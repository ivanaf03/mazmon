export function createAttackTurns({ maxAttackers, pauseMs, turnMs }) {
  const expiresAt = new Map();
  const restsUntil = new Map();

  function finish(id, now, restMs = pauseMs) {
    expiresAt.delete(id);
    restsUntil.set(id, now + restMs);
  }

  function dropStale(contenders, now) {
    const present = new Map(contenders.map((contender) => [contender.id, contender]));
    for (const [id, expiry] of [...expiresAt]) {
      if (!present.has(id)) expiresAt.delete(id);
      else if (now >= expiry && !present.get(id).isBusy) finish(id, now);
    }
  }

  function update(contenders, now) {
    dropStale(contenders, now);
    const waiting = contenders
      .filter(({ id }) => !expiresAt.has(id) && now >= (restsUntil.get(id) ?? 0))
      .sort((first, second) => first.distance - second.distance);
    waiting
      .slice(0, Math.max(0, maxAttackers - expiresAt.size))
      .forEach(({ id }) => expiresAt.set(id, now + turnMs));
  }

  return { update, finish, has: (id) => expiresAt.has(id) };
}
