import react from 'eslint-plugin-react'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.wrangler/**',
      '**/coverage/**',
      '**/playwright-report/**',
      'laravel/**',
      '**/*.md',
      '**/*.json',
      '**/*.sql',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react },
    settings: { react: { version: 'detect' } },
    rules: {
      'react/prop-types': 'off',
      'react/react-in-jsx-scope': 'off',
      // AGENTS.md: no user-facing string literals in JSX. All UI text comes
      // from catalog keys via t(); attribute literals (className, lang, etc.)
      // are not user-facing copy and stay allowed.
      'react/jsx-no-literals': ['error', { noStrings: false, noAttributeStrings: false, allowedStrings: [] }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/vite.config.ts', 'scripts/**/*.mjs'],
    rules: { 'react/jsx-no-literals': 'off' },
  },
)
