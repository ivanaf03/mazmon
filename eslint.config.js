import js from '@eslint/js';
import globals from 'globals';

const BROWSER_LAYERS = ['src/app/**/*.js', 'src/game/**/*.js', 'src/platform/**/*.js'];

function blockImports(modules, message) {
  const group = modules.flatMap((name) => [`**/${name}`, `**/${name}/**`]);
  return { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] };
}

export default [
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  {
    files: ['*.js', 'tools/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['tools/offline/serviceWorker.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use core/random. Never Math.random.',
        },
      ],
    },
  },
  {
    files: BROWSER_LAYERS,
    languageOptions: { globals: globals.browser },
  },
  {
    files: BROWSER_LAYERS,
    ignores: ['src/game/ui/theme.js'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[raw=/^0x[0-9a-fA-F]{6}$/]',
          message: 'Colors live in src/game/ui/theme.js.',
        },
        {
          selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
          message: 'Colors live in src/game/ui/theme.js.',
        },
        {
          selector: "Property[key.name='fontSize']",
          message: 'Font sizes live in src/game/ui/theme.js.',
        },
      ],
    },
  },
  {
    files: ['src/core/**/*.js'],
    rules: blockImports(
      ['phaser', 'content', 'game', 'platform', 'app'],
      'core is pure: it imports no Phaser and no other layer.',
    ),
  },
  {
    files: ['src/content/**/*.js'],
    rules: blockImports(
      ['phaser', 'core', 'game', 'platform', 'app'],
      'content is data only: it imports no Phaser and no other layer.',
    ),
  },
  {
    files: ['src/platform/**/*.js'],
    rules: blockImports(
      ['content', 'game', 'app'],
      'platform may import only core. Content and game data arrive as arguments.',
    ),
  },
  {
    files: ['src/game/**/*.js'],
    rules: blockImports(
      ['content', 'app'],
      'game may import only platform and core. The app hands it the content.',
    ),
  },
];
