import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '.claude/**', // agent worktrees live here
      '**/dist/**',
      '**/.expo/**',
      '**/web-build/**',
      '**/*.config.js',
      '**/*.config.cjs',
      'packages/db/migrations/**',
      'apps/app/expo-env.d.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // RTL rule (CLAUDE.md §2.19): use start/end utilities, never left/right padding/margin.
    files: ['apps/app/**/*.tsx', 'packages/ui/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/(^|\\s)-?(pl|pr|ml|mr)-/]',
          message: 'Use ps-/pe-/ms-/me- (start/end) instead of pl-/pr-/ml-/mr- for RTL support.',
        },
        {
          selector: 'TemplateElement[value.raw=/(^|\\s)-?(pl|pr|ml|mr)-/]',
          message: 'Use ps-/pe-/ms-/me- (start/end) instead of pl-/pr-/ml-/mr- for RTL support.',
        },
      ],
    },
  },
);
