import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKER_SOURCE = fileURLToPath(new URL('./serviceWorker.js', import.meta.url));
const WORKER_FILE = 'sw.js';
const LIST_FILE = 'offline-files.json';

function filesIn(folder) {
  return readdirSync(folder, { recursive: true })
    .map((name) => join(folder, name))
    .filter((path) => statSync(path).isFile())
    .sort();
}

function versionOf(files) {
  const hash = createHash('sha256');
  files.forEach((path) => hash.update(path).update(readFileSync(path)));
  return hash.digest('hex').slice(0, 12);
}

export function offlinePlugin() {
  let folder = null;
  return {
    name: 'mazmon-offline',
    apply: 'build',
    configResolved(config) {
      folder = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const generated = [WORKER_FILE, LIST_FILE].map((name) => join(folder, name));
      const files = filesIn(folder).filter((path) => !generated.includes(path));
      const urls = files.map((path) => `/${relative(folder, path).split(sep).join('/')}`);
      writeFileSync(join(folder, LIST_FILE), JSON.stringify({ version: versionOf(files), urls }));
      copyFileSync(WORKER_SOURCE, join(folder, WORKER_FILE));
    },
  };
}
