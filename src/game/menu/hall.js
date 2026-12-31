import { HALL_TEXTURE } from '../assets/kitArt.js';
import { VIEW } from '../ui/viewport.js';
import { createDarkEyes } from './darkEyes.js';
import { createTorch } from './torch.js';

const TORCHES = { y: 104, columns: [-124, 12, 284, 420, 556] };
const DARKNESS = { x: 338, y: 118, width: 28, height: 24 };

export function createHall(scene, { effects, roll }) {
  scene.add.image(VIEW.width / 2, VIEW.height / 2, HALL_TEXTURE);
  createDarkEyes(scene, { area: DARKNESS, roll });
  TORCHES.columns.forEach((x, index) => createTorch(scene, { x, y: TORCHES.y, index, effects }));
}
