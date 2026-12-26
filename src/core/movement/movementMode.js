export const MOVEMENT_MODES = Object.freeze({ ground: 'ground', swim: 'swim', phase: 'phase' });

const PHASING_TYPES = ['flying', 'ghost'];
const SWIMMER_HAZARDS = Object.freeze({ water: 'water', fire: 'lava' });

export function movementModeOf(types, hazard) {
  if (types.some((type) => PHASING_TYPES.includes(type))) return MOVEMENT_MODES.phase;
  if (types.some((type) => SWIMMER_HAZARDS[type] === hazard)) return MOVEMENT_MODES.swim;
  return MOVEMENT_MODES.ground;
}
