export function browserBackend() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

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
