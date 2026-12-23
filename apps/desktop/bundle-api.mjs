import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiEntry = path.resolve(__dirname, '..', 'api', 'dist', 'index.js');
const outDir = path.resolve(__dirname, 'api-single');
const outFile = path.join(outDir, 'server.cjs');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [apiEntry],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  minify: true,
  treeShaking: true,
  legalComments: 'none',
  logLevel: 'info',
  external: [
    'canvas',
    '@napi-rs/canvas',
    'sharp',
  ],
  banner: {
    js: "const __knaultImportMetaUrl = require('node:url').pathToFileURL(__filename).href;",
  },
  define: {
    'import.meta.url': '__knaultImportMetaUrl',
  },
});

// Copy pdf.worker.mjs alongside server.cjs so pdfjs-dist works without node_modules
const workerCandidates = [
  path.resolve(__dirname, '..', 'api', 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs'),
  path.resolve(__dirname, '..', '..', 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs'),
];
for (const candidate of workerCandidates) {
  if (fs.existsSync(candidate)) {
    fs.copyFileSync(candidate, path.join(outDir, 'pdf.worker.mjs'));
    console.log(`[bundle-api] Copied pdf.worker.mjs from ${candidate}`);
    break;
  }
}

const sizeMb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
console.log(`[bundle-api] Built single-file API bundle: ${outFile} (${sizeMb} MB)`);
