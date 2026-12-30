import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'dist/',
      'dist-portal/',
      'dist-y8/',
      'dist-crazygames/',
      'dist-gamepix/',
      'dist-gamemonetize/',
      'node_modules/',
      'test-results/',
      'playwright-report/',
    ],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'lab/**/*.js', 'portal/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.js', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ['server/**/*.js'],
    languageOptions: { globals: globals.worker },
  },
  { rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^(shield|heal)$' }] } },
];
