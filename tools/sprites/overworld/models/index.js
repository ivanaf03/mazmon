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

const MODELS = new Map(
  [
  amoonguss,
  blitzle,
  bouffalant,
  brambleghast,
  bruteBonnet,
  carracosta,
  chienPao,
  coalossal,
  crustle,
  espathra,
  flamigo,
  frillish,
  gumshoos,
  ironBoulder,
  ironCrown,
  ironJugulis,
  klawf,
  mabosstiff,
  maschiff,
  mrRime,
  okidogi,
  oranguru,
  rabsca,
  shelmet,
  shiinotic,
  shroodle,
  simipour,
  simisear,
  squawkabilly,
  throh,
  tirtouga,
  toedscruel,
  tranquill,
  trumbeak,
  woChien,
  zarude,
  zebstrika,
  ].map((model) => [model.id, model]),
);

export function overworldFor(pokemonId) {
  return MODELS.get(pokemonId) ?? null;
}
