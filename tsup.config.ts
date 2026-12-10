import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    styles: 'src/styles.css',
  },
  format: ['cjs', 'esm'],
  dts: {
    entry: { index: 'src/index.ts' },
    // tsup's declaration build injects `baseUrl`, which TypeScript 6 rejects as
    // deprecated (TS5101). Silenced here so tsconfig stays valid for editors
    // on TypeScript 5.
    compilerOptions: { ignoreDeprecations: '6.0' },
  },
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  // esbuild drops module directives when bundling, so `"use client"` goes back
  // in as a banner. The JS links its own stylesheet so consumers need no
  // separate import.
  banner: ({ format }) =>
    format === 'esm'
      ? { js: '"use client";\nimport "./styles.css";' }
      : { js: '"use client";\nrequire("./styles.css");' },
  esbuildOptions(options) {
    options.jsx = 'automatic'
  },
})
