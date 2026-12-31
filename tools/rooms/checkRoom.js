import { readTemplate } from '../../src/core/rooms/template.js';
import { checkLayout } from './checkLayout.js';
import { checkStructure } from './checkStructure.js';

export function checkRoom(map, layout, options) {
  const structureErrors = checkStructure(map, layout);
  if (structureErrors.length > 0) return structureErrors;
  return checkLayout(readTemplate(map, layout), layout, options);
}
