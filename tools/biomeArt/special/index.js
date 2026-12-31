import { drawBazaar } from './bazaar.js';
import { drawCamp } from './camp.js';
import { drawChampion } from './champion.js';
import { drawCorrupted } from './corrupted.js';
import { drawCrystalBiome } from './crystal.js';
import { drawDojo } from './dojo.js';
import { drawGeode } from './geode.js';
import { drawHearth } from './hearth.js';
import { drawKeystone } from './keystone.js';
import { drawLaboratory } from './laboratory.js';
import { drawNest } from './nest.js';
import { drawObservatory } from './observatory.js';
import { drawOnsen } from './onsen.js';
import { drawOrchard } from './orchard.js';
import { drawOrigin } from './origin.js';
import { drawSunless } from './sunless.js';
import { drawVault } from './vault.js';
import { drawVigil } from './vigil.js';

export const SPECIALS = {
  bazaar: drawBazaar,
  camp: drawCamp,
  champion: drawChampion,
  corrupted: drawCorrupted,
  crystal: drawCrystalBiome,
  dojo: drawDojo,
  geode: drawGeode,
  hearth: drawHearth,
  keystone: drawKeystone,
  laboratory: drawLaboratory,
  nest: drawNest,
  observatory: drawObservatory,
  onsen: drawOnsen,
  orchard: drawOrchard,
  origin: drawOrigin,
  sunless: drawSunless,
  vault: drawVault,
  vigil: drawVigil,
};
