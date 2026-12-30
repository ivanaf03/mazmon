import { defineConfig, loadEnv } from 'vite';
import { offlinePlugin } from './tools/offline/plugin.js';

export default defineConfig(({ mode }) => {
  const isOffline = loadEnv(mode, process.cwd()).VITE_OFFLINE === 'true';
  return { plugins: isOffline ? [offlinePlugin()] : [] };
});
