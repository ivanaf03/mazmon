const DEPLETED = 1e-6;

function leaderOf(team) {
  return team.find((member) => member.health > 0) ?? null;
}

export function fightRoom(team, foes, { model, maxAlive, onDefeat }) {
  const remaining = foes.map((foe) => ({ ...foe }));
  let seconds = 0;
  let damage = 0;
  let leader = leaderOf(team);
  while (remaining.length > 0 && leader) {
    const [target] = remaining;
    const outgoing = model.memberDps(leader, target);
    const incoming = model.incomingDps(remaining.slice(0, maxAlive), leader);
    const step = Math.min(target.health / outgoing, leader.health / incoming);
    seconds += step;
    damage += incoming * step;
    target.health -= outgoing * step;
    leader.health -= incoming * step;
    if (leader.health <= DEPLETED) leader.health = 0;
    if (target.health <= DEPLETED) onDefeat(remaining.shift(), leader);
    leader = leaderOf(team);
  }
  return { seconds, damage, survived: leader !== null };
}

export function reviveTeam(team, ratio) {
  team
    .filter((member) => member.health === 0)
    .forEach((member) => {
      member.health = member.maxHealth * ratio;
    });
}

export function healTeam(team, ratio) {
  team
    .filter((member) => member.health > 0)
    .forEach((member) => {
      member.health = Math.min(member.maxHealth, member.health + member.maxHealth * ratio);
    });
}
