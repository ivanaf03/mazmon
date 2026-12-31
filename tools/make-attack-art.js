import { ATTACK_ART_FILES } from '../src/game/attacks/art/files.js';
import { drawElements, drawEruptions } from './attackArt/elementSheets.js';
import { drawMotifs, drawShots, drawSlash } from './attackArt/sheets.js';
import { writeCanvas } from './capsuleArt/pixelCanvas.js';

writeCanvas(`public/${ATTACK_ART_FILES.shots}`, drawShots());
writeCanvas(`public/${ATTACK_ART_FILES.motifs}`, drawMotifs());
writeCanvas(`public/${ATTACK_ART_FILES.elements}`, drawElements());
writeCanvas(`public/${ATTACK_ART_FILES.eruptions}`, drawEruptions());
writeCanvas(`public/${ATTACK_ART_FILES.slash}`, drawSlash());
