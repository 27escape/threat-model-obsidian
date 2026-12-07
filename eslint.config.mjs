// ESLint (npm run lint). The plugin's source files are not modules: tools/build.mjs joins them into one script, so
// each file uses names the others define, and they are checked as plain scripts with no-undef off and top-level
// names left to the build (a name defined in one file and used in another is not unused). The tools, the tests and
// the toolkit for npm (src/cli) are Node modules, checked in full.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'web/**', 'sample vault/**', 'skills/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: { ...globals.browser, require: 'readonly', module: 'writable' },
    },
    rules: {
      'no-undef': 'off', // names come from the other files of the build, and from Obsidian
      'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      'no-redeclare': 'off', // the same: the build is one script
    },
  },
  {
    files: ['tools/**/*.mjs', 'test/**/*.mjs', 'src/cli/**/*.mjs', 'eslint.config.mjs'],
    // the tools also run code in the page (Playwright's evaluate), where the browser's names and the app's are
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node, ...globals.browser, twShareLink: 'readonly' } },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-regex-spaces': 'off', // the tests match the model's own two-space indents
      'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true, skipRegExps: true }],
    },
  },
];
