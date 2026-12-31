import { pickOne } from '../random/pick.js';
import { createBag } from './bag.js';

const HALF = 0.5;

export function isMonotype({ types }) {
  return types.length === 1;
}

export function pickHome(rooms, type, roll) {
  const homes = rooms.filter((room) => isMonotype(room) && room.types.includes(type));
  return pickOne(homes, roll);
}

function placeKeyOf({ environment, types }) {
  return `${environment} ${types.join(' ')}`;
}

export function combatPlaces(rooms, { combatClass }) {
  const places = new Map();
  for (const room of rooms) {
    if (room.roomClass !== combatClass) continue;
    const { id, environment, types } = room;
    const key = placeKeyOf(room);
    const known = places.get(key) ?? { environment, types, templates: [] };
    places.set(key, { ...known, templates: [...known.templates, id] });
  }
  return [...places.values()];
}

export function createPlacePicker(places, roll) {
  const monotypes = places.filter(isMonotype);
  const mixtures = places.filter((place) => !isMonotype(place));
  const pickPlace = createBag(roll);
  let balance = 0;

  function nextGroup() {
    if (balance === 0) return roll() < HALF ? monotypes : mixtures;
    return balance < 0 ? monotypes : mixtures;
  }

  function enter({ templates, ...place }) {
    balance += isMonotype(place) ? 1 : -1;
    return { ...place, template: pickOne(templates, roll) };
  }

  return {
    next(canHost) {
      const group = nextGroup();
      const hosts = group.filter(canHost);
      return enter(pickPlace(hosts.length > 0 ? hosts : group));
    },
    homeOf: (types) => enter(pickHome(places, pickOne(types, roll), roll)),
  };
}
