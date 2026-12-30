export const OFFLINE_STATUS = Object.freeze({
  downloading: 'downloading',
  ready: 'ready',
  failed: 'failed',
});

const WORKER_URL = '/sw.js';
const LIST_URL = '/offline-files.json';
const HOME_URL = '/index.html';
const CACHE_PREFIX = 'mazmon-offline-';
const PARALLEL_DOWNLOADS = 8;
const ATTEMPTS = 3;
const FRESH = { cache: 'no-store' };

async function fetchFresh(url, attempts = ATTEMPTS) {
  try {
    const response = await fetch(url, FRESH);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response;
  } catch (error) {
    if (attempts <= 1) throw error;
    return fetchFresh(url, attempts - 1);
  }
}

async function ourCaches() {
  return (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX));
}

const isComplete = async (name) => Boolean(await (await caches.open(name)).match(LIST_URL));

async function hasCompleteCopy() {
  return (await Promise.all((await ourCaches()).map(isComplete))).includes(true);
}

async function dropCaches(isUseless) {
  const names = await ourCaches();
  const useless = await Promise.all(names.map(isUseless));
  await Promise.all(
    names.filter((name, index) => useless[index]).map((name) => caches.delete(name)),
  );
}

async function downloadAll(cache, urls, onProgress) {
  const stored = new Set((await cache.keys()).map(({ url }) => new URL(url).pathname));
  const pending = urls.filter((url) => !stored.has(url) && url !== HOME_URL);
  let done = urls.length - pending.length;

  async function work() {
    while (pending.length > 0) {
      const url = pending.pop();
      await cache.put(url, await fetchFresh(url));
      done += 1;
      onProgress(done / urls.length);
    }
  }

  const results = await Promise.allSettled(Array.from({ length: PARALLEL_DOWNLOADS }, work));
  const failure = results.find(({ status }) => status === 'rejected');
  if (failure) throw failure.reason;
}

async function updateCopy(onProgress) {
  const { version, urls } = await (await fetchFresh(LIST_URL)).json();
  const current = CACHE_PREFIX + version;
  if ((await ourCaches()).includes(current) && (await isComplete(current))) return;
  await dropCaches(async (name) => name !== current && !(await isComplete(name)));
  const cache = await caches.open(current);
  await downloadAll(cache, urls, onProgress);
  await cache.put(HOME_URL, await fetchFresh(HOME_URL));
  await cache.put(LIST_URL, new Response(version));
  await dropCaches((name) => name !== current);
}

export async function startOffline(onChange) {
  try {
    await navigator.serviceWorker.register(WORKER_URL);
    await navigator.storage?.persist?.();
    await updateCopy((progress) => onChange({ status: OFFLINE_STATUS.downloading, progress }));
    onChange({ status: OFFLINE_STATUS.ready });
  } catch (error) {
    console.warn('Offline copy not updated', error);
    const isPlayable = 'caches' in window && (await hasCompleteCopy());
    onChange({ status: isPlayable ? OFFLINE_STATUS.ready : OFFLINE_STATUS.failed });
  }
}
