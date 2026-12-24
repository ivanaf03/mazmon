export const COMBAT_EVENTS = Object.freeze({
  fire: 'fire',
  hit: 'hit',
  hurt: 'hurt',
  kill: 'kill',
  roomCleared: 'roomCleared',
});

export function createCombatEvents() {
  const listeners = new Map();

  function off(name, listener) {
    listeners.get(name)?.delete(listener);
  }

  function on(name, listener) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(listener);
    return () => off(name, listener);
  }

  function emit(name, payload) {
    for (const listener of [...(listeners.get(name) ?? [])]) listener(payload);
  }

  return { on, off, emit, clear: () => listeners.clear() };
}
