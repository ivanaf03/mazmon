import { ENVIRONMENT_SHADES } from '../ui/theme.js';
import { averageColor, shadeColor, toHex } from './tilesetPixels.js';

export function environmentTones(pixels, pieces) {
  const floor = averageColor(pixels, pieces.floors);
  const path = averageColor(pixels, [pieces.path]);
  const outline = shadeColor(floor, ENVIRONMENT_SHADES.outline);
  return {
    outline,
    shadow: shadeColor(floor, ENVIRONMENT_SHADES.shadow),
    outlineColor: toHex(outline),
    dustColor: toHex(shadeColor(path, ENVIRONMENT_SHADES.dust)),
  };
}
