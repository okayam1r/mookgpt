/* MookGPT: game loop, rules, intro and sound. All pictures come from art.js. */
'use strict';
(() => {
const $ = id => document.getElementById(id), cv = $('game'), ctx = cv.getContext('2d', { alpha: false });
const FACTS = [
  'Somalia has the longest coastline in mainland Africa.',
  'Somalia is known as the Nation of Poets.',
  'Somali officially adopted the Latin alphabet in 1972.',
  'Somalia has one of the largest camel populations in the world.',
  'In Somalia, rice is often served with a banana.',
  'The explorer Ibn Battuta visited Mogadishu in 1331.',
  'Bananas are botanically berries. Strawberries are not.',
  'The banana plant is a giant herb, not a tree.',
  'A bunch of bananas is called a hand. Each banana is a finger.',
  'Bananas are very slightly radioactive.',
  'Bananas float in water.',
  'Many wild bananas are full of large, hard seeds.',
  'Alan Shepard hit golf balls on the Moon in 1971.',
  'Scotland banned golf in 1457.',
  'A golf hole is 4.25 inches wide.',
  'A player may carry at most 14 clubs in a round.',
  'Three under par on a single hole is called an albatross.',
  'Golf returned to the Olympics in 2016 after 112 years.'
];

/* ---------- Tuning. Distances are in world units; Mook is about 125 tall. ---------- */
const V0 = 330, V1 = 720, RAMP = 60;           // speed: start, limit, seconds to get most of the way
const JUMP_T = .72, JUMP_H = 135, DUCK_T = .8; // every jump is identical
const BULB_PTS = 50, FACT_T = 4;
const KINDS = {
  books: { act: 'jump', box: [-23, 23, 0, 42], draw: drawBooks },
  globe: { act: 'jump', box: [-17, 17, 0, 42], draw: drawGlobe, own: 55 },
  owl:   { act: 'jump', box: [-15, 15, 0, 50], draw: drawOwl },
  dict:  { act: 'duck', box: [-28, 28, 76, 165], draw: drawDict, own: 45 },
  shhh:  { act: 'duck', box: [-44, 44, 76, 170], draw: drawShh }
};

/* ---------- Small helpers ---------- */
const store = { get(k) { try { return localStorage.getItem('mookgpt.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('mookgpt.' + k, v); } catch (e) {} } };
const mq = matchMedia('(prefers-reduced-motion: reduce)'); let calm = mq.matches; mq.addEventListener && mq.addEventListener('change', () => { calm = mq.matches; });
const coarse = matchMedia('(pointer: coarse)').matches;
const pick = a => a[Math.random() * a.length | 0];
const fmt = n => n.toLocaleString('en-US');
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* Facts keep their place between runs, so none repeats until all 18 are used. */
let deck = [], lastFact = -1;
try { deck = JSON.parse(store.get('deck') || '[]').filter(i => Number.isInteger(i) && i >= 0 && i < FACTS.length); } catch (e) {}
function nextFact() {
  if (!deck.length) { deck = shuffle(FACTS.map((_, i) => i)); if (deck[deck.length - 1] === lastFact) deck.unshift(deck.pop()); }
  lastFact = deck.pop(); store.set('deck', JSON.stringify(deck)); return FACTS[lastFact];
}

/* ---------- Players. Scores live on this device only: one line per name, best run counts. ---------- */
/* Address of the shared scoreboard (Firebase Realtime Database). Empty means scores stay on this device.
   It is public by design; what visitors may do with it is limited by database/rules.json. */
const CLOUD = location.hostname === 'localhost' ? store.get('cloud') || '' : 'https://mookgpt-default-rtdb.firebaseio.com'; // local copies never post to the real board
const RUDE = atob('ZnVjayBzaGl0IGN1bnQgbmlnZyBmYWdnIGtpa2Ugc3BpYyBiaXRjaCB3aG9yZSBzbHV0IHJhcGUgbmF6aSBoaXRsZXIgcGVuaXMgdmFnaW5hIGRpY2sgY29jayBwdXNzeSBwb3JuIHJldGFyZA==').split(' '), rude = n => { const q = n.toLowerCase().replace(/[013457@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]).replace(/[^a-z]/g, ''); return RUDE.some(w => q.includes(w)); };
/* One line per name, on every device: the name in lower case is the entry's key. */
const keyOf = n => n.toLowerCase(), tidy = n => n.normalize('NFC').replace(/\s+/g, ' ').replace(/[.#$\/[\]\p{C}]/gu, '').trim().slice(0, 12).replace(/\p{C}/gu, '').replace(/ +/g, ' ').trim();
const SEASON = '2'; // raise this whenever the shared board is reset, so old scores saved on phones are not sent again
if (store.get('season') !== SEASON) { for (const k of ['board', 'best', 'ids', 'sent']) try { localStorage.removeItem('mookgpt.' + k); } catch (e) {} store.set('season', SEASON); }
let sent = {}, world = null; // world: the shared top 50, once loaded
try { sent = JSON.parse(store.get('sent') || '{}'); } catch (e) {}
async function call(path, opt) { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(CLOUD + path, { ...opt, signal: c.signal }); if (!r.ok) throw r.status; return await r.json(); } finally { clearTimeout(t); } }
async function loadWorld() {
  if (!CLOUD) return;
  try { const d = await call('/scores.json?orderBy=%22s%22&limitToLast=50') || {}; world = Object.entries(d).filter(([, r]) => r && typeof r.n === 'string' && r.s > 0 && !rude(r.n)).map(([, r]) => ({ n: r.n.replace(/\p{C}/gu, '').slice(0, 12) || '?', s: r.s })).sort((a, b) => b.s - a.s); } catch (e) {}
  if (state === 'over') drawBoard();
}
async function sendScore() { // sends this player's best, including one that failed to send earlier
  const mine = board.find(r => same(r.n, player)); if (!CLOUD || !mine || !mine.s) return;
  const id = keyOf(player), top = world && world.find(r => same(r.n, player));
  if (mine.s > Math.max(sent['~' + id] || 0, top ? top.s : 0)) try { await call(`/scores/${encodeURIComponent(id)}.json`, { method: 'PUT', body: JSON.stringify({ n: mine.n, s: Math.min(mine.s, 100000), t: { '.sv': 'timestamp' } }) }); sent['~' + id] = mine.s; store.set('sent', JSON.stringify(sent)); } catch (e) {}
  loadWorld();
}
let player = tidy(store.get('name') || ''), board = [];
try { board = JSON.parse(store.get('board') || '[]').filter(r => r && typeof r.n === 'string' && r.s >= 0); } catch (e) {}
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
function record(n, s) { const r = board.find(q => same(q.n, n)); if (!r) board.push({ n, s }); else if (s > r.s) r.s = s; board.sort((a, b) => b.s - a.s); board = board.filter((r, i) => i < 50 || same(r.n, n)); store.set('board', JSON.stringify(board)); }
function begin() {
  const n = tidy($('name').value);
  if (!n) { text('best0', 'Type your name to begin.'); $('name').focus(); return; }
  if (CLOUD && rude(n)) { text('best0', 'Please choose another name.'); $('name').focus(); return; }
  player = n; store.set('name', n); if (!board.length && best) record(n, best); wake(); start(); scrollTo(0, 0);
}
function drawBoard() { // sits on the grass in portrait, above the villagers in landscape
  const e = $('board'), tall = H > W * .9, h = cv.clientHeight, top = tall ? (gy + 50) * S : 10, room = (tall ? h - 10 : (gy - 150) * S) - top;
  e.style.cssText = tall ? `top:${top}px;left:50%;width:min(92%,400px);transform:translateX(-50%);animation:none` : `top:calc(${top}px + var(--t));left:calc(12px + var(--l));width:min(42%,400px)`;
  const n = clamp(Math.floor((room - 46) / 24), 2, 5), mine = board.find(r => same(r.n, player)), shared = world && world.find(r => same(r.n, player)), own = shared && (!mine || shared.s > mine.s) ? shared : mine;
  let all = board, me = board.indexOf(mine); $('where').textContent = world ? 'everyone' : 'on this device';
  if (world) { all = world.filter(r => !same(r.n, player)); if (own) { me = all.findIndex(r => r.s < own.s); if (me < 0) me = all.length; all.splice(me, 0, own); if (state === 'over') text('oBest', fmt(own.s)); } }
  const list = all.slice(0, n).map((r, i) => [i, r]); if (me >= n) list[n - 1] = [me, own];
  $('rows').replaceChildren(...list.map(([i, r]) => { const li = document.createElement('li'); if (i === me) li.className = 'me'; for (const [t, v] of [['b', world && i >= 50 ? '50+' : i + 1], ['span', r.n], ['i', fmt(r.s)]]) { const q = document.createElement(t); q.textContent = v; q.style.fontStyle = 'normal'; li.append(q); } return li; }));
}

/* ---------- View and painted layers ---------- */
let maxDpr = 2, slow = 0, frames = 0, W, H, S, dpr, gy, px, L = {}, layerKey = '';
function layer(w, h, paint, k) { const e = document.createElement('canvas'), s = S * dpr * (k || 1); e.width = Math.round(w * s); e.height = Math.round(h * s); const q = e.getContext('2d'); q.scale(e.width / w, e.height / h); paint(q, w, h); return { e, w, h }; }
function resize() {
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; if (!w || !h) return;
  dpr = Math.min(devicePixelRatio || 1, maxDpr);
  const tall = h > w * .9;
  // Same world scale rules everywhere: at least 500 units across, and room for a jump under the banner.
  S = tall ? Math.min(w / 500, h / 640) : Math.min(w / 680, h / 445); S = Math.min(S, 1.9);
  W = w / S; H = h / S; gy = tall ? H * .69 : Math.max(H * .83, Math.min(H - 76, 366)); px = tall ? 78 : clamp(W * .15, 100, 190);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const key = S.toFixed(3) + dpr;
  if (key !== layerKey) { layerKey = key; L.cloud = layer(1500, 420, paintClouds, .6); L.far = layer(1100, 380, paintFar, .7); L.hills = layer(1500, 320, paintHills, .8); L.town = layer(1500, 250, paintVillage); }
  L.sky = layer(W, gy + 4, (c, a, b) => paintSky(c, a, b, gy), .6);
  L.ground = layer(1200, Math.max(60, H - gy + 18), paintGround);
  if (state === 'title') paintTitle(); if (state === 'over') drawBoard();
}
function strip(l, x, y) { // tile a layer across the view, snapped to device pixels
  const s = S * dpr, w = l.w; x = -(((x % w) + w) % w); for (; x < W; x += w) if (x + w > 0) ctx.drawImage(l.e, Math.round(x * s) / s, y, w + .6, l.h);
}
function backdrop(cam, t) {
  const c = calm ? 0 : cam;
  ctx.drawImage(L.sky.e, 0, 0, W, gy + 4);
  strip(L.cloud, c * .03 + (calm ? 0 : t * 5), Math.max(-120, gy - 610)); if (gy > 700) strip(L.cloud, c * .02 + 640 + (calm ? 0 : t * 3), gy - 860);
  strip(L.far, c * .06, gy - 388); strip(L.hills, c * .16, gy - 326); strip(L.town, c * .42, gy - 260); strip(L.ground, cam, gy - 16);
}
function at(x, y, f, s) { ctx.save(); ctx.translate(x, y); if (s) ctx.scale(s, s); f(); ctx.restore(); }

/* ---------- State ---------- */
let state = 'boot', prev = '', T = 0, last = 0;
let best = +store.get('best') || 0, tipped = false, taught = store.get('taught') === '1';
let R = null; // the current run
function show(id, on) { $(id).hidden = !on; }
const text = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };

function newRun() {
  return { t: 0, d: 0, v: V0, y: 0, jt: -1, dt: 0, held: false, wantJump: 0, wantDuck: false, ph: 0, obs: [], bulbs: [], parts: [], nextX: 0, lastX: 0, count: 0, chain: '', chainN: 0, nextBulb: V0 * 5, pair: null,
    bonus: 0, facts: 0, factT: 0, dead: -1, dv: 0, glasses: null, good: false, teach: taught ? 0 : 1 };
}
function start() {
  if (frames > 240 && slow / frames > .4 && maxDpr > 1) { maxDpr = maxDpr > 1.5 ? 1.5 : 1; resize(); } slow = frames = 0; // older phones trade a little sharpness for smoothness
  R = newRun(); R.nextX = V0 * 2.5;
  if (!tipped) { tipped = true; R.tip = 3; R.nextX = V0 * (taught ? 4.4 : 5.6); R.bulbs.push({ x: V0 * 2.4, y: 62, t: 0 }); R.nextBulb = V0 * 8.5; } // first run of a visit opens with a tip and an easy bulb
  state = 'play'; for (const i of ['title', 'over', 'pause', 'skip', 'shade']) show(i, false); $('caption').className = ''; show('hud', true); $('fact').classList.remove('on'); text('sub', ''); text('pts', '0');
  document.activeElement && document.activeElement.blur(); setHint(R.tip ? 'bulb' : taught ? '' : 'jump');
}
const score = r => Math.floor(r.d / 32) + r.bonus;

/* ---------- Moves ---------- */
function jump() { if (state !== 'play') return; if (R.jt >= 0) { R.wantJump = .13; return; } R.jt = 0; R.dt = 0; R.wantJump = 0; R.wantDuck = false; blip('jump'); if (!calm) dust(6, 0, 60); }
function duck(hold) { if (state !== 'play') return; R.held = !!hold; if (R.jt >= 0) { R.wantDuck = true; return; } if (R.dt <= 0) blip('duck'); R.dt = DUCK_T; }
function dust(n, x, s) { for (let i = 0; i < n; i++) R.parts.push({ x: x - 6 + Math.random() * 14, y: Math.random() * 4, vx: (Math.random() - .7) * s, vy: 20 + Math.random() * 50, r: 3 + Math.random() * 5, a: 0, life: .35 + Math.random() * .25, c: '232,205,150' }); }

/* ---------- What comes next. Gaps are measured in seconds, so speed never makes one impossible. ---------- */
function spawn() {
  const r = R, k = clamp((r.v - V0) / (V1 - V0), 0, 1), jumps = r.t < 12 ? ['books', 'owl', 'books', 'globe'] : ['books', 'owl', 'globe'], ducks = ['dict', 'shhh'];
  let act, gap;
  if (r.count === 0) act = 'jump'; else if (r.count === 1) act = 'duck';
  else if (r.pair) { act = r.pair; r.pair = null; }
  else { act = Math.random() < .5 ? 'jump' : 'duck'; if (r.chainN >= 2) act = r.chain === 'jump' ? 'duck' : 'jump'; }
  const name = r.count === 0 ? 'books' : pick(act === 'jump' ? jumps : ducks), kind = KINDS[name];
  const x = r.nextX; r.obs.push({ name, kind, x, roll: 0, near: false, t: Math.random() * 9 });
  if (x - r.lastX > 0 && x > r.nextBulb) { // a lightbulb either in the open road or above a grounded rival
    const over = act === 'jump' && name !== 'globe' && Math.random() < .5, open = x - r.lastX > r.v * 1.35;
    if (over) { r.bulbs.push({ x, y: 186, t: 0 }); r.nextBulb = x + r.v * 5.6; }
    else if (open) { r.bulbs.push({ x: (x + r.lastX) / 2, y: 62, t: 0 }); r.nextBulb = x + r.v * 5.6; }
  }
  r.chainN = act === r.chain ? r.chainN + 1 : 1; r.chain = act; r.count++; r.lastX = x;
  if (r.count > 5 && !r.justPaired && Math.random() < .12 + k * .6) { r.pair = Math.random() < .8 ? (act === 'jump' ? 'duck' : 'jump') : act; gap = (r.pair === 'jump' && act === 'jump' ? 1.2 : 1.02) - .1 * k + Math.random() * .2; r.justPaired = true; }
  else { gap = lerp(1.95, 1.12, k) + Math.random() * lerp(.7, .45, k); r.justPaired = false; }
  if (r.count < 3) gap = 2.3;
  r.nextX = x + gap * r.v + (kind.box[1] - 20);
}

function step(dt) {
  const r = R; r.t += dt; r.ph += r.v * dt / 27;
  if (r.dead < 0) r.v = V0 + (V1 - V0) * (1 - Math.exp(-r.t / RAMP));
  else { r.dead += dt; r.v = r.dv * Math.pow(Math.max(0, 1 - r.dead / .62), 2); }
  r.d += r.v * dt;
  if (r.jt >= 0) { r.jt += dt; const u = r.jt / JUMP_T; if (u >= 1) { r.jt = -1; r.y = 0; if (r.dead < 0) { if (!calm) dust(5, 0, 60); if (r.wantJump > 0) jump(); else if (r.wantDuck) { r.wantDuck = false; duck(r.held); } } } else r.y = 4 * JUMP_H * u * (1 - u); }
  r.wantJump -= dt; if (r.dt > 0) { r.dt -= dt; if (r.held && r.dt < .05) r.dt = .05; }
  // rivals
  if (r.dead < 0) while (r.nextX < r.d + W + 500) spawn();
  for (const o of r.obs) { const own = o.kind.own; o.t += dt; if (own && r.dead < 0) { // movers begin in the distance so they still arrive on schedule
      const gap = o.x - r.d; if (!o.go && gap < W - px + 60) { o.go = true; o.x += (W - px + 60) * own / r.v; } else if (o.go) { o.x -= own * dt; o.roll -= (r.v * .35 + own) * dt / 25; } } }
  r.obs = r.obs.filter(o => o.x - r.d > -px - 90);
  for (const b of r.bulbs) b.t += dt;
  for (const p of r.parts) { p.a += dt; p.x += (p.vx - (r.dead < 0 ? r.v * .8 : 0)) * dt; p.y += p.vy * dt; p.vy -= (p.g || 90) * dt; } r.parts = r.parts.filter(p => p.a < p.life);
  if (r.factT > 0 && (r.factT -= dt) <= 0) $('fact').classList.remove('on');
  if (r.dead >= 0) { fall(dt); return; }
  // touching things
  const low = r.dt > 0 && r.jt < 0, x0 = -12, x1 = low ? 24 : 15, y0 = r.jt >= 0 ? r.y + 6 : 0, y1 = r.y + (low ? 52 : 100);
  for (const b of r.bulbs) { const x = b.x - r.d; if (!b.got && x > x0 - 20 && x < x1 + 20 && b.y > y0 - 20 && b.y < y1 + 34) { b.got = true; collect(b, x); } }
  r.bulbs = r.bulbs.filter(b => !b.got && b.x - r.d > -px - 60);
  for (const o of r.obs) { const x = o.x - r.d, b = o.kind.box; if (x + b[0] < x1 && x + b[1] > x0 && b[2] < y1 && b[3] > y0) { hit(o); break; } if (!o.done && x + b[1] < x0) { o.done = true; lesson(o); } }
  // first-run lessons
  if (r.tip > 0) { if ((r.tip -= dt) <= 0) setHint(''); }
  else if (r.teach) { const o = r.obs.find(q => !q.done); if (o && r.count && r.teach < 3) setHint(o.x - r.d < r.v * 2.4 || o.kind.act === 'jump' ? o.kind.act : ''); }
  text('pts', fmt(score(r)));
}
function lesson() { if (!R.teach) return; if (++R.teach > 2) { R.teach = 0; taught = true; store.set('taught', '1'); setHint(''); } }
const ARROW = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17V4M4 9.5 10 3.5l6 6"/></svg>';
const BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.5c0-3-3.5-4-3.5-8a6.5 6.5 0 0 1 13 0c0 4-3.5 5-3.5 8zM10 21h4M10 10l2 2 2-2"/></svg>';
let hintNow = '';
function setHint(k) { if (k === hintNow) return; hintNow = k; show('hint', !!k); if (k) { $('hint').className = k; $('hint').innerHTML = `<b>${k === 'bulb' ? BULB : ARROW}</b><span>${k === 'bulb' ? 'Collect the lightbulbs' : k === 'jump' ? (coarse ? 'Tap to jump' : 'Space or up arrow to jump') : (coarse ? 'Swipe down to duck' : 'Down arrow to duck')}</span>`; } }

function collect(b, x) {
  const r = R; r.bonus += BULB_PTS; r.facts++; r.factT = FACT_T; const f = $('fact'); f.textContent = nextFact(); f.classList.add('on'); text('sub', `${r.facts} ${r.facts === 1 ? 'fact' : 'facts'}`); blip('bulb');
  for (let i = 0; i < (calm ? 5 : 14); i++) { const a = i / 14 * TAU; r.parts.push({ x, y: b.y, vx: Math.cos(a) * 130 + r.v * .8, vy: Math.sin(a) * 130 + 30, g: 200, r: 2 + Math.random() * 3, a: 0, life: .5, c: '255,226,110' }); }
}
function hit(o) {
  const r = R; r.dead = 0; r.dv = r.v; r.hit = o; r.y0 = r.y; r.jt = -1; r.dt = 0; setHint(''); blip('hit'); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
  const s = r.final = score(r); const mine = board.find(q => same(q.n, player)); r.isBest = s > (mine ? mine.s : 0); r.good = s >= 400 || (r.isBest && s >= 200); if (s > best) { best = s; store.set('best', s); } record(player, s); r.mine = board.find(q => same(q.n, player)).s;
}
function fall(dt) { // the stumble, the glasses, then the verdict
  const r = R, t = r.dead; r.y = r.y0 * Math.max(0, 1 - t / .4);
  if (!r.glasses && t > .16) r.glasses = { x: 26, y: 100 + r.y, vx: 185, vy: 250, a: 0, w: 11 };
  const g = r.glasses; if (g && !g.rest) { g.vy -= 900 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.a += g.w * dt; if (g.y < 5 && g.vy < 0) { g.y = 5; if (g.vy > -90) { g.rest = true; g.a = 0; } else { g.vy *= -.38; g.vx *= .4; g.w *= .5; blip('tick'); } } }
  if (!r.thud && t > .58) { r.thud = true; blip('thud'); for (const k of [30, 70, 110]) dust(calm ? 2 : 6, k, 160); }
  if (state === 'dying' ? t > 1.75 : false) gameOver();
  if (state === 'play') state = 'dying';
}
function gameOver() {
  state = 'over'; R.overT = 0; $('fact').classList.remove('on'); show('hud', false); show('over', true); drawBoard(); sendScore();
  text('oScore', fmt(R.final)); text('oBest', fmt(R.mine)); text('oFacts', String(R.facts)); blip(R.good ? 'cheer' : 'aww'); $('again').focus({ preventScroll: true });
}

/* ---------- Drawing the run ---------- */
function drawRun(t) {
  const r = R; ctx.save();
  if (!calm && r.dead > .56 && r.dead < .8) ctx.translate(0, Math.sin(r.dead * 90) * 4 * (.8 - r.dead) / .24);
  backdrop(r.d, t);
  const fade = r.dead < 0 ? 1 : clamp(1.7 - r.dead, 0, 1);
  if (state === 'over') crowd(r.overT);
  for (const o of r.obs) { const x = px + o.x - r.d; if (x > W + 90) continue; const a = o === r.hit ? 1 : fade; if (a <= 0 || (o === r.hit && state === 'over')) continue; ctx.globalAlpha = o === r.hit ? clamp((1.75 - r.dead) * 4, 0, 1) : a;
    at(x, gy, () => { if (o === r.hit && o.kind.act === 'jump') { ctx.translate(0, -Math.sin(clamp(r.dead / .4, 0, 1) * Math.PI) * 18); ctx.rotate(clamp(r.dead / .4, 0, 1) * .16); } o.kind.draw(ctx, calm ? 0 : o.t, o.roll); }); ctx.globalAlpha = 1; }
  for (const b of r.bulbs) { ctx.globalAlpha = fade; at(px + b.x - r.d, gy - b.y - (calm ? 0 : Math.sin(b.t * 4) * 4), () => drawBulb(ctx, calm ? 0 : b.t, 1.12)); ctx.globalAlpha = 1; }
  // Mook
  at(px, gy + 1, () => { const lying = r.dead > .4, w = 25 * (1 - r.y / 260); ell(ctx, lying ? 58 : 2, 1, lying ? 66 : w, 4.5); ctx.fillStyle = 'rgba(40,18,8,.32)'; ctx.fill(); });
  at(px, gy - r.y, () => { if (r.dead >= 0) drawStumble(ctx, r.dead); else if (r.jt >= 0) drawMook(ctx, POSE.jump(r.jt / JUMP_T)); else if (r.dt > 0) drawMook(ctx, POSE.duck(r.ph)); else drawMook(ctx, POSE.run(r.ph, clamp((r.v - V0) / (V1 - V0), 0, 1))); });
  if (r.glasses) at(px + r.glasses.x, gy - r.glasses.y, () => { ctx.rotate(r.glasses.a); ctx.scale(1.15, 1.15); ctx.translate(-6, 3); drawGlasses(ctx, 0, 1); });
  for (const p of r.parts) { ctx.fillStyle = `rgba(${p.c},${(1 - p.a / p.life) * .85})`; ell(ctx, px + p.x, gy - p.y, p.r, p.r); ctx.fill(); }
  if (r.dead < 0) heralds();
  ctx.restore();
}
/* On narrow screens a pennant announces rivals just beyond the edge. */
function heralds() {
  const r = R, view = W - px; if (view / r.v > 1.25) return;
  for (const o of r.obs) { const g = o.x - r.d, over = g + o.kind.box[0] - view; if (over < 0 || (o.kind.own && !o.go) || g > r.v * 1.3 + (o.kind.own || 0)) continue; const up = o.kind.act === 'jump';
    at(W - 25, gy - (up ? 34 : 118), () => { rrect(ctx, -17, -19, 34, 38, 7); ctx.fillStyle = up ? '#a62f22' : '#26508c'; ctx.fill(); outline(ctx, 2); ctx.scale(1, up ? 1 : -1); ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -9); ctx.moveTo(-8, -2); ctx.lineTo(0, -10); ctx.lineTo(8, -2); ctx.strokeStyle = '#fff3d2'; ctx.lineWidth = 4; ctx.stroke(); }); break; }
}
function crowd(t) {
  const land = W > H * .9, span = land ? Math.min(W * .5, 520) : W, n = FOLK.length;
  FOLK.forEach((v, i) => { const home = span * (i + .5) / n, side = i < n / 2 ? -1 : 1, from = side < 0 ? home - span * .6 - 60 : home + span * .6 + 60, k = calm ? 1 : clamp(t / .7 - (i % 3) * .12, 0, 1), x = lerp(from, home, 1 - (1 - k) * (1 - k));
    ctx.globalAlpha = land && side > 0 ? k : 1; at(x, gy - 10, () => drawVillager(ctx, v, calm ? i * .13 + (R.good ? .4 : 0) : T, k < 1 ? 'walk' : R.good ? 'cheer' : 'shake', k < 1 ? -side : 1), .98); ctx.globalAlpha = 1; });
}

/* ---------- Intro ---------- */
const SCENES = [[0, 3, 'The year is 1503. There is no Google.', 'mid'], [3, 5.6, 'The people have questions.', ''], [5.6, 9.2, 'They traveled great distances to seek the wisdom of one man.', ''], [9.2, 11.8, 'MookGPT.', 'big'], [11.8, 15.2, 'But his wisdom is scattered across the land. Collect it.', '']];
let IT = 0, scene = -1;
function beginIntro() { state = 'intro'; show('shade', true); IT = 0; scene = -1; }
function endIntro() { $('caption').className = ''; show('skip', false); show('shade', false); title(); swallow = performance.now(); }
function drawIntro(dt) {
  IT += dt; if (IT >= 15.2) { endIntro(); return drawTitleBack(); }
  const n = SCENES.findIndex(s => IT < s[1]), s = SCENES[n], t = IT - s[0], len = s[1] - s[0], q = $('caption');
  if (n !== scene) { scene = n; q.className = s[3]; q.textContent = s[2]; void q.offsetWidth; q.classList.add('on'); }
  if (t > len - .4) q.classList.remove('on');
  show('skip', sound && IT > .8 && !(ac && ac.state === 'running'));
  if (n === 0) { ctx.fillStyle = '#070403'; ctx.fillRect(0, 0, W, H); }
  if (n === 1) sunrise(t, len); if (n === 2) gathering(t); if (n === 3) reveal(t); if (n === 4) scatter(t);
  const d = Math.max(1 - t / .5, 1 - (len - t) / .35); if (n && d > 0 && !(n === 4 && t < .5)) { ctx.fillStyle = `rgba(7,4,3,${clamp(d, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}
function sunrise(t, len) {
  const k = calm ? .8 : ease(t / len); ctx.save(); const z = 1.12 - k * .08; ctx.translate(W / 2, gy); ctx.scale(z, z); ctx.translate(-W / 2, -gy); backdrop(300, t); 
  const sky = ctx.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#7d8f8a'); sky.addColorStop(.5, '#d9b27c'); sky.addColorStop(1, '#ffd58a'); ctx.fillStyle = sky; ctx.fillRect(-20, -200, W + 40, gy + 160);
  const sx = W * .68, sy = gy - 60 - k * 225, g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 300); g.addColorStop(0, 'rgba(255,236,170,1)'); g.addColorStop(.13, 'rgba(255,196,100,.75)'); g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, gy - 20); ell(ctx, sx, sy, 34, 34); ctx.fillStyle = '#fff0c0'; ctx.fill(); strip(L.far, 18, gy - 388); strip(L.hills, 48, gy - 326); strip(L.town, 126, gy - 260); strip(L.ground, 300, gy - 16); ctx.restore();
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${lerp(70, 255, k) | 0},${lerp(50, 226, k) | 0},${lerp(86, 190, k) | 0},1)`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  ctx.textAlign = 'center'; ctx.font = '700 46px Georgia,serif'; for (let i = 0; i < 7; i++) { const a = calm ? .8 : t * 1.1 - i * .22; if (a <= 0) continue; const x = W * (.12 + i * .13), y = gy - 150 - (i % 3) * 26 - a * 34; ctx.globalAlpha = clamp(a * 2, 0, 1) * clamp(2.4 - a, 0, 1); ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.strokeText('?', x, y); ctx.fillStyle = '#ffe9ae'; ctx.fillText('?', x, y); } ctx.globalAlpha = 1;
}
function gathering(t) {
  backdrop(520 + (calm ? 0 : t * 14), t); const sp = Math.min(W / 7.2, 105), x0 = W / 2 - sp * 3;
  FOLK.forEach((v, i) => { const k = calm ? 1 : clamp((t - i * .1) / 1.7, 0, 1), x = x0 + i * sp - (1 - k) * (W * .8 + 80), on = k >= 1; at(x, gy + (i % 2 ? 12 : -4), () => drawVillager(ctx, v, calm ? i : t, on ? 'wonder' : 'walk', 1), 1.05);
    const b = t - 1.9 - i * .13; if (b > 0) at(x + 8, gy - 128 * v.s - (v.hat === 'hennin' ? 26 : 0) + (i % 2 ? 12 : -4), () => { const z = calm ? 1 : Math.min(1, b * 6) * (1 + Math.sin(b * 5) * .04); ctx.scale(z, z); ell(ctx, 0, -8, 15, 14); ctx.fillStyle = '#fdf3d6'; ctx.fill(); outline(ctx, 1.8); ctx.font = '700 21px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText('?', 0, -7); }); });
}
function doorway(open) { // his front door, at 0,0
  const c = ctx; c.fillStyle = '#d9b27c'; c.fillRect(-110, -230, 220, 230); c.strokeStyle = 'rgba(60,30,15,.8)'; c.lineWidth = 2.5; c.strokeRect(-110, -230, 220, 230);
  strokes(c, rng(4), 60, -105, -225, 200, 220, ['#f0d6a0', '#b98a55'], 22, .3); poly(c, [-124, -226, 0, -300, 124, -226]); c.fillStyle = '#a34c2c'; c.fill(); c.stroke();
  for (const k of [-1, 1]) { rrect(c, k * 80 - 14, -150, 28, 40, 13); c.fillStyle = '#6b5440'; c.fill(); outline(c, 2); c.fillStyle = '#a34c2c'; c.fillRect(k * 80 - 18, -110, 36, 7); c.strokeRect(k * 80 - 18, -110, 36, 7); for (let i = 0; i < 4; i++) { ell(c, k * 80 - 12 + i * 8, -114, 5, 5); c.fillStyle = i % 2 ? '#e9d9ad' : '#b9543a'; c.fill(); } }
  const arch = (w, h) => { c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h + w); c.arc(0, -h + w, w, Math.PI, 0); c.lineTo(w, 0); c.closePath(); };
  arch(52, 172); c.fillStyle = '#c7a070'; c.fill(); outline(c, 2.4); c.strokeStyle = 'rgba(60,30,15,.55)'; c.lineWidth = 1.6; for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; c.beginPath(); c.moveTo(Math.cos(a) * 39, -120 + Math.sin(a) * 39); c.lineTo(Math.cos(a) * 52, -120 + Math.sin(a) * 52); c.stroke(); }
  arch(39, 159); c.fillStyle = '#ffcf73'; c.fill(); outline(c, 2.4);
  c.save(); arch(38, 158); c.clip(); const g = c.createRadialGradient(0, -80, 10, 0, -80, 110); g.addColorStop(0, '#fff0b8'); g.addColorStop(1, '#c97d2c'); c.fillStyle = g; c.fillRect(-60, -170, 120, 170);
  const w = 39 * (1 - open); if (w > 1) for (const k of [-1, 1]) { c.fillStyle = '#6f4123'; const x = k < 0 ? -39 : 39 - w; c.fillRect(x, -170, w, 170); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, -170, w, 170); } c.restore();
}
function reveal(t) {
  const land = W > H * .9, z = land ? 1.12 : Math.min(W / 300, gy * .6 / 300, 1.75), x = land ? W * .72 : W / 2, open = calm ? 1 : ease(t / .6), k = calm ? 1 : ease((t - .35) / .9), adj = calm ? 0 : clamp(1 - Math.abs(t - 1.75) / .38, 0, 1);
  ctx.save(); ctx.translate(x, gy); ctx.scale(z, z); ctx.translate(-x, -gy); backdrop(700, t); at(x, gy - 8, () => doorway(open)); ctx.restore();
  at(x, gy + 8 + k * 10, () => { const s = z * lerp(.82, 1.06, k); ctx.scale(s, s); if (k > .02) { ell(ctx, 0, 1, 26, 5); ctx.fillStyle = 'rgba(40,18,8,.35)'; ctx.fill(); ctx.globalAlpha = clamp(k * 5, 0, 1); const e = ease(adj);
    const p = POSE.stand(t, { hands: [[-8, 31], [lerp(10, 22, e), lerp(31, -20, e)]], bend: [1, -1], head: { gy: -e * 1.6, rot: -.03 * e, look: .4 } }); if (k < 1) { const st = Math.sin(t * 12) * 5; p.feet = [[-8 - st, -Math.max(0, st)], [9 + st, -Math.max(0, -st)]]; } drawMook(ctx, p); ctx.globalAlpha = 1;
    if (t > 1.85 || calm) { const a = calm ? .8 : clamp(1 - Math.abs(t - 2.1) / .3, 0, 1); at(20, -104, () => { ctx.rotate(t); ctx.fillStyle = `rgba(255,255,240,${a})`; ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 2 : 13 * a; ctx.lineTo(Math.cos(i * TAU / 8) * q, Math.sin(i * TAU / 8) * q); } ctx.fill(); }); } } });
}
function scatter(t) {
  backdrop(700 + (calm || t < 1.7 ? 0 : (t - 1.7) * 200), t); const run = calm ? 0 : Math.max(0, t - 1.7), x = W * .32 + run * run * 260 + run * 90, s = 1.25;
  at(x, gy, () => { ell(ctx, 2, 1, 25, 4.5); ctx.fillStyle = 'rgba(40,18,8,.32)'; ctx.fill(); if (run > 0) drawMook(ctx, POSE.run(t * 14, .5)); else drawMook(ctx, POSE.stand(t, { hands: t > .4 ? [[-22, -22], [24, -18]] : 0, bend: [1, -1], head: { wide: t > .4, mouth: t > .4 ? 'open' : 'smirk', rot: t > .4 ? -.12 : 0, look: .6 } })); }, s);
  for (let i = 0; i < 9; i++) { const a = calm ? .35 + i * .05 : t - .25 - i * .12; if (a < 0) continue; const X = W * .32 + 10 + a * (70 + i * 26) + a * a * 60, Y = gy - 165 - Math.sin(Math.min(a, 1.4) * 1.5) * (60 + (i * 47) % 150) * (W > H * .9 ? .3 : 1) + Math.sin(a * 5 + i) * 8; if (X < W + 50) at(X, Y, () => drawBulb(ctx, t + i, .95 * Math.min(1, a * 4))); }
}

/* ---------- Title ---------- */
function title() { state = 'title'; show('title', true); show('hud', false); show('over', false); text('best0', best ? `Best score: ${fmt(best)}` : ''); $('name').value = player; if (CLOUD) text('who0', 'Your name, shown to all players'); paintTitle(); loadWorld(); }
let titleKey = '';
function paintTitle() { const c = $('portrait'), w = c.clientWidth, h = c.clientHeight; if (!w || titleKey === w + 'x' + h) return; titleKey = w + 'x' + h; const k = Math.min(devicePixelRatio || 1, 3); c.width = w * k; c.height = h * k; const q = c.getContext('2d'), m = w * .035; q.scale(k, k); drawFramed(q, m, m * .7, w - 2 * m, h - 2.2 * m); }
function drawTitleBack() { backdrop(T * 18, T); }

/* ---------- Sound: a small lute, on by default. Browsers hold it back until the first tap or key ---------- */
let ac, master, sound = store.get('sound') !== '0', beat = 0, nextNote = 0;
const TUNE = [62, 0, 65, 67, 69, 0, 70, 69, 67, 0, 64, 60, 62, 64, 65, 0, 62, 0, 65, 67, 69, 0, 70, 69, 67, 65, 64, 61, 62, 0, 62, 0], BASS = [50, 53, 48, 45, 50, 53, 45, 50];
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(f, at0, len, vol, type, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, at0); if (to) o.frequency.exponentialRampToValueAtTime(to, at0 + len); g.gain.setValueAtTime(0, at0); g.gain.linearRampToValueAtTime(vol, at0 + .008); g.gain.exponentialRampToValueAtTime(.0008, at0 + len); o.connect(g).connect(master); o.start(at0); o.stop(at0 + len + .02); }
function wake() { if (!sound) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .85; const lim = ac.createDynamicsCompressor(); master.connect(lim).connect(ac.destination); } if (ac.state !== 'running') ac.resume(); } catch (e) { sound = false; } }
function music() { if (!sound || !ac || ac.state !== 'running') return; if (state !== 'play' && state !== 'title' && state !== 'intro') { nextNote = 0; return; } if (nextNote < ac.currentTime) nextNote = ac.currentTime + .05; while (nextNote < ac.currentTime + .15) { const d = state === 'play' ? lerp(.21, .14, (R.v - V0) / (V1 - V0)) : .27, n = TUNE[beat % 32]; if (n) { tone(hz(n), nextNote, .5, .13); tone(hz(n) * 2, nextNote, .2, .035, 'sine'); } if (beat % 4 === 0) tone(hz(BASS[(beat >> 2) % 8]), nextNote, .8, .13); beat++; nextNote += d; } }
function blip(k) { if (!sound || !ac || ac.state !== 'running') return; const t = ac.currentTime; ({ jump: () => tone(300, t, .16, .16, 'triangle', 560), duck: () => tone(330, t, .14, .13, 'triangle', 190), bulb: () => [74, 78, 81, 86].forEach((n, i) => tone(hz(n), t + i * .055, .35, .15, 'sine')), hit: () => tone(240, t, .35, .25, 'sawtooth', 70), thud: () => tone(110, t, .25, .5, 'sine', 40), tick: () => tone(2300, t, .06, .08, 'sine'), cheer: () => [62, 66, 69, 74, 69, 74].forEach((n, i) => tone(hz(n), t + i * .11, .4, .17)), aww: () => [65, 64, 61, 58].forEach((n, i) => tone(hz(n), t + i * .22, .5, .15)) })[k](); }
function paintSound() { $('sound').setAttribute('aria-pressed', sound); $('sound').setAttribute('aria-label', sound ? 'Turn sound off' : 'Turn sound on'); $('sound').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#2a1810" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5v5h4l5 4.5V5L7 9.5z" fill="#2a1810"/>${sound ? '<path d="M15.5 9a4 4 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="m16 9.5 5.5 5.5M21.5 9.5 16 15"/>'}</svg>`; }

/* ---------- Input ---------- */
let press = null;
function primary() { wake(); if (state === 'intro') return true; /* the intro always plays through */ if (state === 'pause') { resume(); return true; } return false; }
let swallow = -1e9;
addEventListener('pointerdown', e => {
  if (e.target.closest('button')) { wake(); return; } if (e.button > 0) return; if (primary()) return; if (state !== 'play') return;
  // A finger may be starting a swipe, so wait a beat (or for the lift) before calling it a tap.
  const p = press = { id: e.pointerId, y: e.clientY, x: e.clientX, done: false, jumpAt: 0 }; if (e.pointerType === 'mouse') { p.done = true; jump(); } else p.timer = setTimeout(() => { if (!p.done) { p.done = true; p.jumpAt = performance.now(); jump(); } }, 75);
});
addEventListener('pointermove', e => { const p = press; if (!p || p.id !== e.pointerId || p.ducked) return; const dy = e.clientY - p.y; if (dy > 16 && dy > Math.abs(e.clientX - p.x) * .8) { clearTimeout(p.timer); p.ducked = true; if (p.jumpAt && performance.now() - p.jumpAt < 90 && R && state === 'play') { R.jt = -1; R.y = 0; } p.done = true; duck(true); } });
function lift(e) { const p = press; if (!p || p.id !== e.pointerId) return; clearTimeout(p.timer); if (!p.done && e.type === 'pointerup') jump(); if (R) R.held = false; press = null; }
addEventListener('pointerup', lift); for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, wake); // phones only unlock audio when the finger lifts
 addEventListener('pointercancel', lift);
addEventListener('keydown', e => {
  if (e.target === $('name')) return; // typing, not playing
  const up = e.code === 'Space' || e.code === 'ArrowUp', dn = e.code === 'ArrowDown'; if (!up && !dn && e.code !== 'Enter' && e.code !== 'Escape') return;
  const onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON'; if (e.repeat) { if (up || dn) e.preventDefault(); return; }
  if (state === 'play') { if (onBtn && e.code !== 'ArrowUp' && !dn) document.activeElement.blur(); e.preventDefault(); wake(); if (up) jump(); if (dn) duck(true); if (e.code === 'Escape') pause(); return; }
  if (onBtn && (e.code === 'Space' || e.code === 'Enter')) return; e.preventDefault(); if (primary()) return; if (dn || e.code === 'Escape') return; if (state === 'title') begin(); else if (state === 'over') start();
});
addEventListener('keyup', e => { if (e.code === 'ArrowDown' && R) R.held = false; });
for (const ev of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(ev, e => { if (e.target !== $('name')) e.preventDefault(); });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('who').onsubmit = e => { e.preventDefault(); if (performance.now() - swallow > 350) begin(); }; $('change').onclick = () => { title(); $('name').focus(); $('name').select(); }; $('again').onclick = () => { wake(); start(); };
$('sound').onclick = () => { sound = !sound; store.set('sound', sound ? '1' : '0'); if (sound) wake(); else if (ac) ac.suspend(); paintSound(); $('sound').blur(); };
$('share').onclick = async () => {
  const n = R.facts, data = { title: 'MookGPT', text: `I scored ${fmt(R.final)} and collected ${n} ${n === 1 ? 'fact' : 'facts'} before MookGPT reached his message limit.`, url: 'https://mookgpt.com' };
  if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(data.text + ' ' + data.url); toast('Score copied. Paste it anywhere.'); } catch (e) { toast('Copying is blocked here. Send friends to mookgpt.com.'); }
};
let toastT; function toast(s) { text('toast', s); show('toast', true); clearTimeout(toastT); toastT = setTimeout(() => show('toast', false), 2600); }
function pause() { if (state === 'play') { state = 'pause'; show('pause', true); R.held = false; press = null; } }
function resume() { state = 'play'; show('pause', false); last = 0; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (ac) ac.suspend(); } else { last = 0; if (sound && ac) ac.resume(); } });
let rz, turned = ''; addEventListener('resize', () => { const o = innerWidth; /* width only: a closing keyboard is not a rotation */ if (o !== turned) { turned = o; pause(); } clearTimeout(rz); rz = setTimeout(resize, 60); });

/* ---------- Loop ---------- */
function frame(now) {
  requestAnimationFrame(frame); if (last && state === 'play') { frames++; if (now - last > 21) slow++; } let dt = last ? Math.min((now - last) / 1000, .034) : .016; last = now; T += dt;
  ctx.setTransform(S * dpr, 0, 0, S * dpr, 0, 0); music();
  if (state === 'intro') drawIntro(dt); else if (state === 'title') drawTitleBack();
  else if (R) { if (state !== 'pause') step(dt); if (state === 'over') R.overT += dt; if (R.hit && state === 'dying') setHint(''); drawRun(T); }
}
turned = innerWidth; paintSound(); resize();
const fonts = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('40px Fell'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fonts.catch(() => {}).then(() => { beginIntro(); requestAnimationFrame(frame); });
// Hooks used only by the automated play-tests.
window.__mook = { get run() { return R; }, get state() { return state; }, set state(s) { state = s; }, get view() { return { W, H, S, gy, px }; }, KINDS, step, start, jump, duck, hit, FACTS, intro(t) { IT = t; } };
})();
