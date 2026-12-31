import tseslint from 'typescript-eslint'

export default [
  { ignores: ['**/node_modules/**', '.local/**', 'dist/**', 'UnityHydra/**', 'public/**'] },
  {
    files: ['src/**/*.ts', 'src/**/*.tsx', 'vite.config.ts'],
    languageOptions: { parser: tseslint.parser },
    rules: {
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-duplicate-case': 'error',
      'no-constant-binary-expression': 'error',
      'no-unsafe-finally': 'error',
      'no-async-promise-executor': 'error',
      'no-fallthrough': 'error',
      'no-self-assign': 'error',
    },
  },
]
