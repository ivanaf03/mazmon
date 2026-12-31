import { loadPokemonSprites, releaseUnusedSprites } from '../assets/pokemonSprites.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { loadRoom } from '../rooms/roomLoader.js';
import { fillTemplate } from '../ui/format.js';
import { showLoadingScreen } from '../ui/loadingScreen.js';
import { floorTracks } from './roomPlace.js';
import { floorPokemon } from './roomVisit.js';

function testPokemon(visit) {
  const bosses = visit.bosses.flatMap(({ pokemon, helpers }) => [pokemon, ...helpers]);
  const guards = visit.guardian ? [visit.guardian.pokemon, ...visit.guardian.escorts] : [];
  return [...new Set([visit.player, ...visit.enemies, ...guards, ...bosses])];
}

function showFloorLoading(scene, { floor, text }) {
  showLoadingScreen(scene, {
    title: fillTemplate(text.run.loading, { floor }),
    caption: text.loading.caption,
    tips: text.loading.tips,
  });
}

export function loadRoomAssets(scene, { session, visit, pokedex, balance, text, audio }) {
  const pokemonList = session
    ? floorPokemon(pokedex, session, balance.specialRooms)
    : testPokemon(visit);
  if (!session || session.newFloor) releaseUnusedSprites(scene, pokemonList);
  if (session?.newFloor) {
    showFloorLoading(scene, { floor: session.run.floor, text });
    audio.releaseMusicExcept(floorTracks(pokedex, session.plan, MUSIC_TRACKS.boss));
  }
  loadPokemonSprites(scene, pokemonList, {
    typeChart: pokedex.typeChart,
    fallbackSize: balance.actor.fallbackSpriteSize,
  });
  loadRoom(scene, visit);
}
