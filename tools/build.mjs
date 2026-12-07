// Bundles demo/ + src/ into a single self-contained HTML file: dist/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const r = await build({ entryPoints: ['demo/main.js'], bundle: true, minify: true, format: 'esm', write: false, target: 'es2022', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('demo/index.html', 'utf8').replace('<script type="module" src="./main.js"></script>', () => `<script type="module">${js}</script>`); // fn form: JS may contain $& patterns
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KiB`);
