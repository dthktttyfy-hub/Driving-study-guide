import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const appFiles = ['src/**/*.{ts,tsx}', 'tests/browser/**/*.ts']

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/offline/worker.js', 'tests/browser/fixtures/deployed-worker.js'],
    languageOptions: {
      globals: { ...globals.serviceworker, PRECACHE: 'readonly', RELEASE: 'readonly' },
    },
  },
  ...tseslint.configs.recommendedTypeChecked.map(config => ({ ...config, files: appFiles })),
  {
    files: appFiles,
    plugins: { 'react-hooks': reactHooks },
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
)
