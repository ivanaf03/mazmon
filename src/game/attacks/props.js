import { wearShot } from './art/shotArt.js';

export function showProp(kit, { prop, elapsedMs }, { x, y, ...look }) {
  wearShot(prop, look, Math.floor(elapsedMs / kit.visuals.shotFrameMs));
  prop.setPosition(x, y).setVisible(true);
}
