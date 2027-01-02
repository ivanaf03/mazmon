import { REST_ART_FOLDER } from '../src/game/rest/shrineGeometry.js';
import { drawLight } from './capsuleArt/ballArt.js';
import { writeCanvas } from './capsuleArt/pixelCanvas.js';
import { drawRestShrine } from './restArt/shrineArt.js';

writeCanvas(`public/${REST_ART_FOLDER}shrine.png`, drawRestShrine());
writeCanvas(`public/${REST_ART_FOLDER}light.png`, drawLight());
