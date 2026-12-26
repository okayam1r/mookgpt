// Packs the site into a single HTML file for previewing. Run: node tools/one-file.js
const fs = require('fs'), path = require('path'), S = path.join(__dirname, '../docs/'), r = f => fs.readFileSync(S + f, 'utf8'), d = f => 'data:font/woff2;base64,' + fs.readFileSync(S + f).toString('base64');
let h = r('index.html').replace(/\?v=\d+/g, '').replace(/<link rel="(preload|icon|apple-touch-icon|canonical)".*\n/g, ''); const css = r('style.css').replace('fell.woff2', d('fell.woff2')).replace('numerals.woff2', d('numerals.woff2'));
h = h.replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`); for (const f of ['art.js', 'game.js']) h = h.replace(`<script src="${f}"></script>`, () => `<script>${r(f)}</script>`);
fs.writeFileSync(path.join(__dirname, '../MookGPT-preview.html'), h);
