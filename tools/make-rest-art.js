import { REST_ART_FOLDER } from '../src/game/rest/lanternGeometry.js';
import { drawLight } from './capsuleArt/lanternArt.js';
import { writeCanvas } from './capsuleArt/pixelCanvas.js';
import { drawRestLantern } from './restArt/lanternArt.js';

writeCanvas(`public/${REST_ART_FOLDER}lantern.png`, drawRestLantern());
writeCanvas(`public/${REST_ART_FOLDER}light.png`, drawLight());
