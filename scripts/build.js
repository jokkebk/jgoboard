#!/usr/bin/env node

import { build } from 'vite';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const entry = resolve(__dirname, '../src/index.js');
const tsconfigPath = resolve(__dirname, '../tsconfig.json');
const distPath = resolve(__dirname, '../dist');
const subpathEntries = [
  { name: 'core', entry: resolve(__dirname, '../src/core.js') },
  { name: 'renderer', entry: resolve(__dirname, '../src/renderer.js') },
  { name: 'presets', entry: resolve(__dirname, '../src/presets.js') },
  { name: 'sgf', entry: resolve(__dirname, '../src/sgf.js') },
  { name: 'player', entry: resolve(__dirname, '../src/player.js') },
];

async function buildSubpathBundles() {
  for (const subpath of subpathEntries) {
    console.log(`🔨 Building ${subpath.name} subpath (ESM + CJS)...`);

    await build({
      build: {
        lib: {
          entry: subpath.entry,
          formats: ['es', 'cjs'],
        },
        rollupOptions: {
          external: [],
          output: [
            {
              format: 'es',
              entryFileNames: `${subpath.name}.js`,
              preserveModules: false,
            },
            {
              format: 'cjs',
              entryFileNames: `${subpath.name}.cjs`,
              exports: 'named',
              interop: 'auto',
              preserveModules: false,
            },
          ],
        },
        minify: false,
        sourcemap: true,
        emptyOutDir: false,
        outDir: 'dist',
      },
    });

    console.log(`✅ ${subpath.name} subpath complete`);
  }
  console.log('');
}

function buildTypes() {
  console.log('🔨 Generating type definitions...');
  const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
  execFileSync(process.execPath, [tsc, '-p', tsconfigPath, '--outDir', distPath], {
    stdio: 'inherit',
  });
  console.log('✅ Type definitions complete\n');
}

async function buildAll() {
  try {
    console.log('🔨 Building ESM + CJS (unminified)...');

    // 1) ESM + CJS (unminified; let app bundlers minify)
    await build({
      build: {
        lib: {
          entry,
          formats: ['es', 'cjs'],
        },
        rollupOptions: {
          external: [],
          output: [
            {
              format: 'es',
              entryFileNames: 'jgoboard.js',
              preserveModules: false,
            },
            {
              format: 'cjs',
              entryFileNames: 'jgoboard.cjs',
              exports: 'named',
              interop: 'auto',
              preserveModules: false,
            },
          ],
        },
        minify: false,
        sourcemap: true,
        emptyOutDir: true,
        outDir: 'dist',
      },
    });

    console.log('✅ ESM + CJS complete\n');

    buildTypes();

    await buildSubpathBundles();

    console.log('🔨 Building UMD (minified)...');

    // 2) UMD (minified + sourcemap for browsers/CDNs)
    await build({
      build: {
        lib: {
          entry,
          name: 'JGO',
          formats: ['umd'],
          fileName: () => 'jgoboard.umd.min.js',
        },
        rollupOptions: {
          external: [],
          output: {
            globals: {},
          },
        },
        minify: 'terser',
        terserOptions: {
          compress: {
            drop_console: false,
            drop_debugger: true,
          },
          format: {
            comments: false,
            preamble: '/*! jGoBoard - (c) Joonas Pihlajamaa - Licensed under CC-BY-NC-4.0 */',
          },
        },
        sourcemap: true,
        emptyOutDir: false,
        outDir: 'dist',
      },
    });

    console.log('✅ UMD complete\n');
    console.log('🎉 All builds completed successfully!');
    console.log('\nGenerated files:');
    console.log('  - jgoboard.js (ESM, unminified, v5 entry)');
    console.log('  - jgoboard.cjs (CJS, unminified, v5 entry)');
    console.log(
      '  - core.{js,cjs}, renderer.{js,cjs}, presets.{js,cjs}, sgf.{js,cjs}, player.{js,cjs} (subpath bundles)'
    );
    console.log('  - jgoboard.umd.min.js (UMD, minified, v5 entry)');
    console.log('  - Source maps for all formats');
    console.log('  - *.d.ts (TypeScript definitions from src/)');
  } catch (error) {
    console.error('❌ Build failed:', error);
    process.exit(1);
  }
}

buildAll();
