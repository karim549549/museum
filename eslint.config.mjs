import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const ban = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', '.claude/**', '.specify/**']),

  // Outside a feature, import only from its index.ts.
  {
    files: ['src/app/**', 'src/shared/**'],
    rules: ban([
      {
        group: ['@/features/*/*', '**/features/*/*'],
        message: 'Import a feature only through its index.ts.',
      },
    ]),
  },
  // shared never imports features or app.
  {
    files: ['src/shared/**'],
    rules: ban([
      {
        group: ['@/features/*', '**/features/**', '@/app/*'],
        message: 'shared must not import features or app.',
      },
    ]),
  },
  // Features never import each other.
  {
    files: ['src/features/gallery/**'],
    rules: ban([
      {
        group: ['@/features/contact*', '**/features/contact*'],
        message: 'Features never import each other.',
      },
    ]),
  },
  {
    files: ['src/features/contact/**'],
    rules: ban([
      {
        group: ['@/features/gallery*', '**/features/gallery*'],
        message: 'Features never import each other.',
      },
    ]),
  },
  // logic/ is pure: only shared, no React, no three.js.
  {
    files: ['src/features/*/logic/**'],
    rules: ban([
      {
        group: [
          'react',
          'react-dom',
          'react/*',
          'three',
          'three/*',
          '@react-three/*',
          'next',
          'next/*',
        ],
        message: 'logic/ must stay pure: no React, no three.js.',
      },
      {
        group: [
          '@/app/*',
          '@/features/*',
          '../scene/*',
          '../ui/*',
          '../grid/*',
          '../input',
          '../store',
        ],
        message: 'logic/ imports only shared.',
      },
    ]),
  },
]);

export default eslintConfig;
