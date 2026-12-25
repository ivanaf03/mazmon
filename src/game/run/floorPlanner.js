import { generateFloorPlan } from '../../core/dungeon/floorPlan.js';
import { combatTemplates } from '../../core/dungeon/templates.js';
import { createRun, nextFloor } from '../../core/run/runState.js';

export function createFloorPlanner({ pokedex, balance, layout }) {
  const levels = pokedex.allFloors();
  const templates = combatTemplates(pokedex.allRooms(), layout);
  const pool = pokedex.allPokemon();
  const bossIdsFor = (floor) => pokedex.bossesOnFloor(floor).map((boss) => boss.pokemonId);
  const planFor = (seed, floor) =>
    generateFloorPlan({
      seed,
      floor,
      levels,
      rules: balance.dungeon,
      pool,
      templates,
      allies: balance.recruit,
      bossIds: bossIdsFor(floor),
    });

  return {
    isLastFloor: (run) => run.floor >= levels.length,
    startRun(seed, team) {
      const plan = planFor(seed, 1);
      return {
        run: createRun({ seed, startCell: plan.startCell, team }),
        plan,
        entrySide: null,
        newFloor: true,
      };
    },
    advance(run) {
      const plan = planFor(run.seed, run.floor + 1);
      return { run: nextFloor(run, plan.startCell), plan, entrySide: null, newFloor: true };
    },
  };
}
