import { loadPokemonSprites, releaseUnusedSprites } from '../assets/pokemonSprites.js';
import { MUSIC_TRACKS } from '../audio/soundEvents.js';
import { loadRoom } from '../rooms/roomLoader.js';
import { fillTemplate } from '../ui/format.js';
import { showLoadingScreen } from '../ui/loadingScreen.js';
import { floorPokemon, floorTracks, roomTrack } from './roomVisit.js';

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

function queueMusic(scene, { session, visit, pokedex, audio }) {
  if (session?.newFloor) {
    const tracks = floorTracks(pokedex, session.plan, MUSIC_TRACKS.boss);
    audio.releaseMusicExcept(tracks);
    tracks.forEach((track) => audio.queueMusic(scene.load, track));
  }
  audio.queueMusic(scene.load, roomTrack(visit, MUSIC_TRACKS.boss));
}

export function loadRoomAssets(scene, { session, visit, pokedex, balance, text, audio }) {
  const pokemonList = session
    ? floorPokemon(pokedex, session, balance.specialRooms.hosts)
    : testPokemon(visit);
  if (!session || session.newFloor) releaseUnusedSprites(scene, pokemonList);
  if (session?.newFloor) showFloorLoading(scene, { floor: session.run.floor, text });
  loadPokemonSprites(scene, pokemonList, {
    typeChart: pokedex.typeChart,
    fallbackSize: balance.actor.fallbackSpriteSize,
  });
  queueMusic(scene, { session, visit, pokedex, audio });
  loadRoom(scene, visit);
}
