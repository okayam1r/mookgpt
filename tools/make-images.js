// Redraws preview.jpg and the icons from art.js. Run: node tools/make-images.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), S = path.join(__dirname, '../docs/');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); const font = f => fs.readFileSync(S + f).toString('base64');
  await p.setContent(`<style>@font-face{font-family:Fell;src:url(data:font/woff2;base64,${font('fell.woff2')})}@font-face{font-family:Num;src:url(data:font/woff2;base64,${font('numerals.woff2')})}body{margin:0}</style><canvas id=c width=1200 height=630></canvas>`);
  await p.addScriptTag({ content: fs.readFileSync(S + 'art.js', 'utf8') });
  await p.evaluate(async () => { await document.fonts.load('40px Fell'); await document.fonts.load('40px Num'); const c = document.getElementById('c').getContext('2d'); let g = c.createRadialGradient(400, 280, 60, 600, 320, 760); g.addColorStop(0, '#7a2c24'); g.addColorStop(1, '#260d0a'); c.fillStyle = g; c.fillRect(0, 0, 1200, 630);
    drawFramed(c, 96, 26, 388, 578); c.textAlign = 'center'; c.fillStyle = '#fbeec8'; c.font = '126px Fell'; c.fillText('MookGPT', 838, 300); c.font = '42px Num,Fell'; c.fillText('The year is 1503.', 838, 385); c.fillText('There is no Google.', 838, 437); });
  await p.screenshot({ path: S + 'preview.jpg', type: 'jpeg', quality: 86 });
  for (const [n, z] of [['favicon.png', 64], ['touch-icon.png', 180]]) { await p.setViewportSize({ width: z, height: z }); await p.evaluate(z => { const e = document.getElementById('c'); e.width = e.height = z; const c = e.getContext('2d'); c.fillStyle = '#e2b95c'; c.fillRect(0, 0, z, z); c.translate(z * .5, z * .5); c.scale(z / 62, z / 62); drawHead(c, {}); }, z); await p.screenshot({ path: S + n }); }
  await b.close(); })();
