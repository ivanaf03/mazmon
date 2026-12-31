import { amoonguss } from './amoonguss.js';
import { blitzle } from './blitzle.js';
import { bouffalant } from './bouffalant.js';
import { brambleghast } from './brambleghast.js';
import { bruteBonnet } from './bruteBonnet.js';
import { carracosta } from './carracosta.js';
import { chienPao } from './chienPao.js';
import { coalossal } from './coalossal.js';
import { crustle } from './crustle.js';
import { espathra } from './espathra.js';
import { flamigo } from './flamigo.js';
import { frillish } from './frillish.js';
import { gumshoos } from './gumshoos.js';
import { ironBoulder } from './ironBoulder.js';
import { ironCrown } from './ironCrown.js';
import { ironJugulis } from './ironJugulis.js';
import { klawf } from './klawf.js';
import { mabosstiff } from './mabosstiff.js';
import { maschiff } from './maschiff.js';
import { mrRime } from './mrRime.js';
import { okidogi } from './okidogi.js';
import { oranguru } from './oranguru.js';
import { rabsca } from './rabsca.js';
import { shelmet } from './shelmet.js';
import { shiinotic } from './shiinotic.js';
import { shroodle } from './shroodle.js';
import { simipour } from './simipour.js';
import { simisear } from './simisear.js';
import { squawkabilly } from './squawkabilly.js';
import { throh } from './throh.js';
import { tirtouga } from './tirtouga.js';
import { toedscruel } from './toedscruel.js';
import { tranquill } from './tranquill.js';
import { trumbeak } from './trumbeak.js';
import { woChien } from './woChien.js';
import { zarude } from './zarude.js';
import { zebstrika } from './zebstrika.js';

const REPAINTS = {
  514: simisear,
  516: simipour,
  520: tranquill,
  522: blitzle,
  523: zebstrika,
  538: throh,
  558: crustle,
  564: tirtouga,
  565: carracosta,
  591: amoonguss,
  592: frillish,
  616: shelmet,
  626: bouffalant,
  732: trumbeak,
  735: gumshoos,
  756: shiinotic,
  765: oranguru,
  839: coalossal,
  866: mrRime,
  893: zarude,
  931: squawkabilly,
  942: maschiff,
  943: mabosstiff,
  944: shroodle,
  947: brambleghast,
  949: toedscruel,
  950: klawf,
  954: rabsca,
  956: espathra,
  973: flamigo,
  986: bruteBonnet,
  993: ironJugulis,
  1001: woChien,
  1002: chienPao,
  1014: okidogi,
  1022: ironBoulder,
  1023: ironCrown,
};

export function repaintFor(pokemonId) {
  return REPAINTS[pokemonId] ?? null;
}
