// Builds the single-file game: node build.mjs [output.html]
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const lib = await build({ entryPoints: [new URL('src/three-entry.js', import.meta.url).pathname], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'none' });
const face = (sub, w, range) => {
  const f = new URL(`node_modules/@fontsource/baloo-bhai-2/files/baloo-bhai-2-${sub}-${w}-normal.woff2`, import.meta.url);
  return `@font-face{font-family:"Baloo Bhai 2";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(f).toString('base64')}) format("woff2");unicode-range:${range}}`;
};
const GU = 'U+0951-0952,U+0964-0965,U+0A80-0AFF,U+200C-200D,U+20B9,U+25CC,U+A830-A839', LA = 'U+0000-00FF,U+2013-2014,U+2018-201D,U+2022,U+2026,U+00D7';
const fonts = [600, 800].flatMap(w => [face('gujarati', w, GU), face('latin', w, LA)]).join('\n');
const game = ['util', 'audio', 'models', 'world', 'game', 'ui'].map(n => `/* ===== ${n}.js ===== */\n` + r(`src/${n}.js`)).join('\n');
const put = (s, k, v) => s.split(k).join(v);
let html = r('src/shell.html');
html = put(html, '/*STYLE*/', r('src/style.css'));
html = put(html, '/*FONTS*/', fonts);
html = put(html, '/*THREE*/', lib.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
html = put(html, '/*GAME*/', game);
const out = process.argv[2] || new URL('index.html', import.meta.url).pathname;
writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB');
