import { writeFileSync } from 'node:fs';

const BASE_URL = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/';
const PAUSE_MS = 200;
const MAX_ATTEMPTS = 5;
const FIRST_RETRY_MS = 2000;
const NOT_FOUND = 404;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetry(status) {
  return status === 429 || status >= 500;
}

export async function download(path) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const response = await fetch(`${BASE_URL}${path}`);
    await wait(PAUSE_MS);
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    if (response.status === NOT_FOUND) return null;
    if (!shouldRetry(response.status)) throw new Error(`${path}: HTTP ${response.status}`);
    await wait(FIRST_RETRY_MS * 2 ** attempt);
  }
  throw new Error(`${path}: gave up after ${MAX_ATTEMPTS} attempts`);
}

export async function downloadTo(path, destination) {
  const buffer = await download(path);
  if (buffer) writeFileSync(destination, buffer);
  return Boolean(buffer);
}

export async function downloadText(path) {
  const buffer = await download(path);
  return buffer ? buffer.toString('utf8') : null;
}
