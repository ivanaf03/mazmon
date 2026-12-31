import { SOUND_EVENTS } from './soundEvents.js';

const AUDIO_KEY = 'audio';

export function playSound({ registry }, event) {
  registry.get(AUDIO_KEY)?.play(event);
}

export function playMove(scene) {
  if (scene.scene.isActive()) playSound(scene, SOUND_EVENTS.move);
}
