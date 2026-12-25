const OPPOSING_TEAM = { player: 'enemy', enemy: 'player' };

export function createFighters() {
  const byId = new Map();
  const byTeam = new Map(Object.keys(OPPOSING_TEAM).map((team) => [team, []]));
  let nextId = 1;

  function add(fighter) {
    const entry = { ...fighter, id: nextId, alive: true, warning: null };
    nextId += 1;
    entry.actor.fighterId = entry.id;
    byId.set(entry.id, entry);
    byTeam.set(entry.team, [...byTeam.get(entry.team), entry]);
    return entry;
  }

  function remove(fighter) {
    fighter.alive = false;
    fighter.warning = null;
    byTeam.set(
      fighter.team,
      byTeam.get(fighter.team).filter((member) => member !== fighter),
    );
  }

  return {
    add,
    remove,
    get: (id) => byId.get(id),
    team: (team) => byTeam.get(team),
    foesOf: (fighter) => byTeam.get(OPPOSING_TEAM[fighter.team]),
    living: () => [...byTeam.values()].flat(),
  };
}
