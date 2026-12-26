import { combatRoleOf } from '../../core/combat/roles.js';
import { generateFloorPlan, roomOf } from '../../core/dungeon/floorPlan.js';
import { combatTemplates } from '../../core/dungeon/templates.js';
import { createRun, nextFloor } from '../../core/run/runState.js';

function createRoleLookup(pokedex, balance) {
  const rules = {
    meleeRange: balance.enemy.meleeRange,
    supportEffects: balance.enemy.supportEffects,
  };
  const roles = new Map();
  return (pokemon) => {
    if (!roles.has(pokemon.id)) {
      const attack = pokedex.attackForType(pokemon.types[0]);
      roles.set(pokemon.id, combatRoleOf(pokemon, attack, rules));
    }
    return roles.get(pokemon.id);
  };
}

export function createFloorPlanner({ pokedex, balance, layout }) {
  const floors = pokedex.allFloors();
  const templates = combatTemplates(pokedex.allRooms(), layout);
  const environments = pokedex.allEnvironments();
  const pool = pokedex.allPokemon();
  const knownIds = new Set(pool.map((pokemon) => pokemon.id));
  const roleOf = createRoleLookup(pokedex, balance);
  const isPlayable = (run) =>
    run.floor <= floors.length &&
    run.team.members.every((member) => knownIds.has(member.pokemonId));
  const planFor = (seed, floor, allyMisses) =>
    generateFloorPlan({
      seed,
      floor,
      floors,
      rules: balance.dungeon,
      experience: balance.experience,
      pool,
      templates,
      environments,
      allies: balance.recruit,
      allyMisses,
      roleOf,
      bosses: pokedex.allBosses(),
      pokemonOf: pokedex.getPokemon,
    });

  return {
    roleOf,
    floorCount: floors.length,
    isLastFloor: (run) => run.floor >= floors.length,
    startRun(seed, team) {
      const plan = planFor(seed, 1, 0);
      return {
        run: createRun({ seed, startCell: plan.startCell, team }),
        plan,
        entrySide: null,
        newFloor: true,
      };
    },
    advance(run) {
      const allyMisses = planFor(run.seed, run.floor, run.allyMisses).allyMissesAfter;
      const plan = planFor(run.seed, run.floor + 1, allyMisses);
      const next = nextFloor(run, { startCell: plan.startCell, allyMisses });
      return { run: next, plan, entrySide: null, newFloor: true };
    },
    resume({ run, entrySide }) {
      if (!isPlayable(run)) return null;
      const plan = planFor(run.seed, run.floor, run.allyMisses);
      if (!roomOf(plan, run.currentRoom)) return null;
      return { run, plan, entrySide, newFloor: true };
    },
  };
}
