const REMOVED = '';

function openBackend(name) {
  try {
    return window[name];
  } catch {
    return null;
  }
}

export const browserBackend = () => openBackend('localStorage');
export const tabBackend = () => openBackend('sessionStorage');

export function createStorage({ backend, onWarn }) {
  const memory = new Map();
  let warned = false;

  function attempt(action, fallback) {
    try {
      return action();
    } catch (error) {
      if (!warned) onWarn(error);
      warned = true;
      return fallback;
    }
  }

  return {
    load(key) {
      if (memory.has(key)) return memory.get(key);
      return attempt(() => backend.getItem(key), null);
    },
    save(key, value) {
      memory.set(key, value);
      attempt(() => backend.setItem(key, value), null);
    },
    remove(key) {
      memory.set(key, null);
      attempt(() => backend.removeItem(key), null);
    },
  };
}

export function createGuestStorage({ tab, device }) {
  return {
    load(key) {
      const value = tab.load(key) ?? device.load(key);
      return value === REMOVED ? null : value;
    },
    save: (key, value) => tab.save(key, value),
    remove: (key) => tab.save(key, REMOVED),
  };
}
