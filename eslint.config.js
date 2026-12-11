import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['**/dist', '**/coverage'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'max-lines': ['error', 150],
      'max-lines-per-function': ['error', 40],
      'no-var': 'error',
    },
  },
  {
    files: ['**/tests/**'],
    rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' },
  },
];
