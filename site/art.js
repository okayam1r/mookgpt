/* MookGPT: every picture in the game is drawn here, in code. */
'use strict';
const INK = '#2a1810', TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

/* Mook's features, all in one place. */
const MOOK = {
  skin: '#a9683a', skinLit: '#d0914f', skinDark: '#74401f',
  beard: '#20130d', beardLit: '#3d271a', lip: '#8d4638',
  robe: '#2b2420', robeLit: '#4d4030', sash: '#54482f', sashLit: '#86754a',
  trim: '#b58f45', sleeve: '#8a6228', sleeveLit: '#c2954a',
  hose: '#6b2a26', shoe: '#3b2115', metal: '#e9dcc0'
};

function outline(c, w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
function ell(c, x, y, rx, ry, r) { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, TAU); }
function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function poly(c, p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
/* Two-bone limb: finds the elbow or knee, then draws an inked tapering limb. */
function limb(c, x1, y1, x3, y3, l1, l2, bend, w1, w2, col1, col2) {
  let dx = x3 - x1, dy = y3 - y1, d = Math.hypot(dx, dy) || .01, m = l1 + l2 - .5;
  if (d > m) { x3 = x1 + dx / d * m; y3 = y1 + dy / d * m; dx = x3 - x1; dy = y3 - y1; d = m; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * bend;
  const x2 = x1 + dx * a / d - dy * h / d, y2 = y1 + dy * a / d + dx * h / d;
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = w1 + 2.6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.lineWidth = w2 + 2.6; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x3, y3); c.stroke();
  c.strokeStyle = col2; c.lineWidth = w2; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x3, y3); c.stroke();
  c.strokeStyle = col1; c.lineWidth = w1; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  return [x3, y3];
}

/* ---------- Mook ---------- */
function drawGlasses(c, detail, loose) {
  // Rimless: glassy lenses, almost no edge, with bright metal bridge and temples.
  for (const [x, w] of [[-6.5, 14], [10.6, 9.6]]) {
    rrect(c, x, -8.2, w, 10.6, 2.8);
    if (loose) { c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); } c.fillStyle = loose ? 'rgba(235,246,240,.8)' : 'rgba(255,248,225,.17)'; c.fill();
    c.strokeStyle = 'rgba(255,248,228,.75)'; c.lineWidth = detail ? .45 : .8; c.stroke();
    c.beginPath(); c.moveTo(x + w * .24, 1); c.lineTo(x + w * .5, -7); c.lineTo(x + w * .68, -7); c.lineTo(x + w * .42, 1); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.17)'; c.fill();
  }
  c.strokeStyle = 'rgba(42,24,16,.55)'; c.lineWidth = 2; c.lineCap = 'round';
  const metal = () => { c.beginPath(); c.moveTo(6, -4.6); c.quadraticCurveTo(9, -6.2, 12, -4.8); c.moveTo(-4.4, -5); c.lineTo(-8, -5.2); c.lineTo(-17, -3.6); c.moveTo(18.4, -5); c.lineTo(21.2, -5.2); c.stroke(); };
  metal(); c.strokeStyle = MOOK.metal; c.lineWidth = 1.1; metal();
}

/* Back of his head, for when the face is in the road. */
function drawHeadDown(c) {
  const M = MOOK;
  c.beginPath(); c.moveTo(-17, 12); c.bezierCurveTo(-22, -12, -12, -27, 2, -27); c.bezierCurveTo(15, -27, 21, -14, 18.5, 6); c.bezierCurveTo(17, 22, -12, 25, -17, 12); c.closePath();
  const g = c.createRadialGradient(-7, -12, 2, 0, -2, 32); g.addColorStop(0, M.skinLit); g.addColorStop(.55, M.skin); g.addColorStop(1, M.skinDark); c.fillStyle = g; c.fill(); outline(c, 1.6);
  ell(c, -6, -19, 3, 6, .75); c.fillStyle = 'rgba(255,232,190,.55)'; c.fill();
  c.beginPath(); c.moveTo(-8, 15); c.quadraticCurveTo(1, 19, 10, 15); c.moveTo(-6, 19); c.quadraticCurveTo(1, 22, 8, 19); c.strokeStyle = 'rgba(80,38,18,.6)'; c.lineWidth = 1.1; c.stroke();
  c.beginPath(); c.moveTo(6, 6); c.lineTo(10, 5); c.quadraticCurveTo(13, 12, 19.4, 8); c.bezierCurveTo(20, 22, 10, 27, 0, 23); c.quadraticCurveTo(6, 16, 6, 6); c.closePath(); c.fillStyle = M.beard; c.fill(); outline(c, 1.4);
  ell(c, 4, 1, 4.4, 6.6, .1); c.fillStyle = M.skin; c.fill(); outline(c, 1.4); c.beginPath(); c.arc(4.4, 1, 2.6, -1.4, 1.6); c.strokeStyle = M.skinDark; c.lineWidth = 1; c.stroke();
}
/* Head centred on 0,0, about 44 wide and 54 tall, facing right. */
function drawHead(c, o) {
  o = o || {}; const M = MOOK, D = o.detail; if (o.down) return drawHeadDown(c);
  c.save(); c.rotate(o.rot || 0); if (o.scale) c.scale(o.scale, o.scale);
  // ear
  ell(c, -17, 1, 4.4, 6.6, -.15); c.fillStyle = M.skin; c.fill(); outline(c, D ? .8 : 1.5);
  c.beginPath(); c.arc(-17.2, 1, 2.6, 2, 5.2); c.strokeStyle = M.skinDark; c.lineWidth = 1; c.stroke();
  // face
  const face = () => { c.beginPath(); c.moveTo(-17, 2); c.bezierCurveTo(-21, -14, -12, -27, 2, -27); c.bezierCurveTo(15, -27, 21, -15, 19.6, -5);
    c.bezierCurveTo(22.5, 2, 22.5, 11, 18, 17.5); c.bezierCurveTo(13, 26, 5, 27, -1, 26); c.bezierCurveTo(-12, 25, -18.5, 14, -17, 2); c.closePath(); };
  face();
  let g = c.createRadialGradient(7, -13, 2, 2, -2, 32);
  g.addColorStop(0, M.skinLit); g.addColorStop(.55, M.skin); g.addColorStop(1, M.skinDark);
  c.fillStyle = g; c.fill();
  // cheeks and crown shine
  c.save(); c.clip();
  const glow = (x, y, r, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(245,184,110,${a})`); q.addColorStop(1, 'rgba(245,184,110,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
  glow(-3, 7, 8, .55); glow(17, 7, 5, .4); glow(5, -20, 11, .5);
  ell(c, 4, -21.5, 6, 2.2, -.15); c.fillStyle = 'rgba(255,232,190,.5)'; c.fill();
  c.restore();
  // jawline beard
  c.beginPath(); c.moveTo(-17.2, 1); c.bezierCurveTo(-18.8, 16, -11, 28, 1, 29); c.bezierCurveTo(10, 29.8, 18.5, 24, 21, 12);
  c.quadraticCurveTo(18.6, 13, 17.8, 14.5); c.bezierCurveTo(16.5, 20, 13.5, 21, 9.5, 20.6); c.bezierCurveTo(3, 21.4, -.5, 19.5, -2, 15.6);
  c.bezierCurveTo(-7, 15, -11, 10, -12.6, 1); c.closePath();
  g = c.createLinearGradient(0, 5, 0, 30); g.addColorStop(0, M.beardLit); g.addColorStop(.5, M.beard); c.fillStyle = g; c.fill();
  if (D) { // soft stubble along the beard's edge
    const r = rng(41); c.lineWidth = .35;
    for (let i = 0; i < 420; i++) {
      const t = r(), a = lerp(2.9, .12, t), R = 1 - r() * .13, x = 1 + Math.cos(a) * 18 * R, y = 6 + Math.sin(a) * 22 * R;
      c.strokeStyle = r() < .5 ? 'rgba(32,19,13,.8)' : 'rgba(84,56,36,.55)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 1.6, y + 1.6 + r()); c.stroke();
    }
  }
  face(); outline(c, D ? .7 : 1.6);
  // mouth: a closed, knowing smile, one corner a touch higher
  const s = o.mouth || 'smirk';
  if (s === 'open') { ell(c, 9, 16, 4, 3.8); c.fillStyle = '#4a1712'; c.fill(); outline(c, .9); }
  else {
    c.beginPath(); c.moveTo(0, 12.2); c.quadraticCurveTo(9, 23.4, 17.8, 11.4); c.quadraticCurveTo(13, 11.4, 9.6, 12.4); c.quadraticCurveTo(5, 11.4, 0, 12.2);
    c.fillStyle = M.lip; c.fill(); ell(c, 9, 17, 3.6, .8); c.fillStyle = 'rgba(240,170,130,.4)'; c.fill();
    c.beginPath(); c.moveTo(-1.6, 11); c.quadraticCurveTo(.4, 13.6, 4.4, 14.5); c.quadraticCurveTo(12.5, 16, 18.6, 10); c.strokeStyle = '#34120c'; c.lineWidth = D ? .8 : 1.3; c.stroke();
    c.beginPath(); c.moveTo(-3.4, 8.4); c.quadraticCurveTo(-4.4, 11, -2.2, 13); c.strokeStyle = 'rgba(80,38,18,.7)'; c.lineWidth = .8; c.stroke();
  }
  // thin moustache
  c.beginPath(); c.moveTo(-1.8, 12.2); c.bezierCurveTo(1, 8.8, 5, 7.8, 9.4, 9.2); c.bezierCurveTo(13, 7.8, 17, 8.4, 18.8, 11);
  c.bezierCurveTo(15.5, 10.4, 12, 10.6, 9.4, 11.4); c.bezierCurveTo(5.5, 10.5, 2, 10.8, -1.8, 12.2); c.fillStyle = M.beard; c.fill();
  // nose, broad and soft
  c.beginPath(); c.moveTo(8.6, -3); c.bezierCurveTo(9, 1, 5, 2, 5, 5); c.bezierCurveTo(5.4, 7.6, 8, 7, 10, 8); c.bezierCurveTo(12, 7.4, 15, 7.4, 15.2, 4.8); c.bezierCurveTo(15, 2.4, 12.6, 1, 12, -3);
  g = c.createRadialGradient(10.6, 3, 0, 10, 3, 7); g.addColorStop(0, '#dda05c'); g.addColorStop(1, 'rgba(169,104,58,0)'); c.fillStyle = g; c.fill();
  c.beginPath(); c.moveTo(5.6, 2.6); c.bezierCurveTo(3.8, 5.6, 6, 7.6, 7.6, 6.6); c.quadraticCurveTo(10, 8.8, 12.6, 6.8); c.bezierCurveTo(14.6, 7.6, 16.2, 5.4, 14.8, 3);
  c.strokeStyle = M.skinDark; c.lineWidth = D ? .8 : 1.2; c.stroke();
  // eyes: relaxed lids, knowing look
  const lx = o.look || 0, bl = o.blink ? .15 : 1;
  for (const [x, w] of [[.8, 4.4], [15, 3.3]]) {
    ell(c, x, -2.6, w, 2.5 * bl); c.fillStyle = '#f4e8d2'; c.fill();
    if (!o.blink) { ell(c, x + 1 + lx, -2.6, 1.9, 2.2); c.fillStyle = '#2a140b'; c.fill(); ell(c, x + 1.6 + lx, -3.5, .6, .6); c.fillStyle = '#fff'; c.fill(); }
    c.beginPath(); c.moveTo(x - w - .4, -2.4); c.quadraticCurveTo(x, -7 + (o.wide ? -1.5 : .6), x + w + .4, -2.8); c.strokeStyle = INK; c.lineWidth = D ? .9 : 1.3; c.stroke();
    c.beginPath(); c.moveTo(x - w * .7, .5); c.quadraticCurveTo(x, 1.6, x + w * .7, .4); c.strokeStyle = 'rgba(80,38,18,.5)'; c.lineWidth = .6; c.stroke();
  }
  // brows, one a little raised
  const b = o.wide ? -3 : 0;
  c.fillStyle = M.beard;
  c.beginPath(); c.moveTo(-7.4, -8.8 + b); c.quadraticCurveTo(-1, -15.8 + b, 6.8, -10.4 + b); c.quadraticCurveTo(0, -11 + b, -7.4, -8.8 + b); c.fill();
  c.beginPath(); c.moveTo(10.6, -10 + b); c.quadraticCurveTo(16, -14.2 + b, 19.8, -9 + b); c.quadraticCurveTo(15, -10.2 + b, 10.6, -10 + b); c.fill();
  if (o.glasses !== false) { c.save(); c.translate(o.gx || 0, o.gy || 0); drawGlasses(c, D); c.restore(); }
  c.restore();
}

function hand(c, x, y, r) { ell(c, x, y, r, r); c.fillStyle = MOOK.skin; c.fill(); outline(c, 1.5); }

/* Whole figure. Origin at the ground between his feet, y up is negative, about 125 tall. */
function drawMook(c, p) {
  const M = MOOK, hx = p.hx || 0, hy = p.hy === undefined ? -42 : p.hy, lean = p.lean || 0, T = p.torso || 36, fl = p.flap || 0;
  const sx = hx + Math.sin(lean) * T, sy = hy - Math.cos(lean) * T;
  const F = p.feet || [[-7, 0], [9, 0]], H = p.hands || [[-12, 26], [14, 26]], flare = p.flare || 0;
  const arm = i => {
    const x = sx + (i ? 3 : -3), y = sy + 5, q = limb(c, x, y, x + H[i][0], y + H[i][1], 17, 17, p.bend ? p.bend[i] : 1, 12, 9, i ? M.robeLit : M.robe, i ? M.sleeve : '#66481f');
    hand(c, q[0], q[1], 4.6);
    if (i) { c.strokeStyle = 'rgba(226,184,104,.55)'; c.lineWidth = 1; c.beginPath(); c.arc(q[0], q[1], 8, 2.6, 4.2); c.stroke(); }
  };
  arm(0);
  for (let i = 0; i < 2; i++) {
    const f = F[i], q = limb(c, hx + (i ? 3 : -4), hy + 2, f[0], f[1] - 5, 19, 19, -1, 9, 7, M.hose, M.hose);
    c.save(); c.translate(q[0], q[1] + 1); c.rotate(f[2] || 0);
    c.beginPath(); c.moveTo(-5, -3); c.lineTo(3, -3); c.quadraticCurveTo(12, 0, 13, 3); c.quadraticCurveTo(4, 5, -5, 4); c.closePath(); c.fillStyle = M.shoe; c.fill(); outline(c, 1.4); c.restore();
  }
  // robe
  const ca = Math.cos(lean), sa = Math.sin(lean), hem = p.hem === undefined ? 24 : p.hem;
  const P = (x, y) => [hx + x * ca - y * sa, hy + x * sa + y * ca], L = (a, b) => { const q = P(a, b); c.lineTo(q[0], q[1]); };
  const Q = (a, b, x, y) => { const q = P(a, b), r = P(x, y); c.quadraticCurveTo(q[0], q[1], r[0], r[1]); };
  c.beginPath(); { const s = P(-9, -T - 1); c.moveTo(s[0], s[1]); }
  L(10, -T - 1); Q(17, -T + 8, 14, -8); Q(17, 4, 17 + (p.front || 0), hem - 2);
  const back = -19 - flare; Q(9, hem + 5 + fl * 2, 3, hem + fl); Q(-4, hem - 3 - fl * 2, back * .55, hem - fl * 2); Q(back * .8, hem + 3 + fl * 2, back, hem - 5 - flare * .5 + fl * 3);
  Q(-15, 0, -13, -10); Q(-17, -T + 8, -9, -T - 1); c.closePath();
  const g = c.createLinearGradient(sx - 14, 0, sx + 18, 0); g.addColorStop(0, M.robe); g.addColorStop(.7, M.robeLit); g.addColorStop(1, M.robe);
  c.fillStyle = g; c.fill(); outline(c, 1.8);
  c.strokeStyle = 'rgba(15,8,5,.45)'; c.lineWidth = 1.2;
  for (const k of [-8, 0, 8]) { const a = P(k * .7, -8), b = P(k * 1.2 - flare * .3, hem - 5); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + fl, (a[1] + b[1]) / 2, b[0], b[1]); c.stroke(); }
  // neckline: warm skin, then an embroidered band
  c.save(); c.translate(sx, sy); c.rotate(lean);
  c.beginPath(); c.moveTo(-8, -3); c.lineTo(11, -3); c.quadraticCurveTo(12, 7, 4, 8); c.quadraticCurveTo(-6, 8, -8, -3); c.closePath(); c.fillStyle = M.skinDark; c.fill();
  c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-5, 9.5, 4, 9.5); c.quadraticCurveTo(12, 9, 12, 0); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = M.trim; c.lineWidth = 2.2; c.stroke();
  // sash across the shoulder
  c.beginPath(); c.moveTo(-11, 3); c.quadraticCurveTo(2, 15, 13, 27); c.lineTo(8, 32); c.quadraticCurveTo(-5, 22, -13, 13); c.closePath(); c.fillStyle = M.sash; c.fill(); outline(c, 1.1);
  c.beginPath(); c.moveTo(-10, 7); c.quadraticCurveTo(1, 17, 10, 28); c.strokeStyle = M.sashLit; c.lineWidth = 1.6; c.stroke();
  c.restore();
  const hd = p.head || {}, n = p.neck || [5, -20];
  if (p.handsFront) { drawAt(c, sx + n[0], sy + n[1], () => drawHead(c, hd)); arm(1); }
  else { arm(1); drawAt(c, sx + n[0], sy + n[1], () => drawHead(c, hd)); }
}
function drawAt(c, x, y, f) { c.save(); c.translate(x, y); f(); c.restore(); }

const POSE = {
  run(ph, k) { // k: 0..1 speed
    const f = i => { const a = ph + i * Math.PI, s = Math.sin(a); return [-Math.cos(a) * (18 + 4 * k) + 1, -Math.max(0, s) * 15, s > 0 ? .55 * Math.cos(a) + .35 : 0]; };
    const F = [f(0), f(1)], bob = -Math.abs(Math.sin(ph)) * 4, sw = Math.cos(ph);
    return { hy: -41 + bob, lean: .13 + .1 * k, feet: F, hands: [[-sw * 19 + 3, 14 - Math.abs(sw) * 5], [sw * 19 + 5, 14 - Math.abs(sw) * 5]], bend: [-1, -1],
      flap: Math.sin(ph * 2) * 2.2, flare: 7 + 5 * k, hem: 22, front: Math.max(0, Math.max(F[0][0], F[1][0]) - 10) * .5, head: { rot: Math.sin(ph * 2) * .035 } };
  },
  jump(u) { // u: 0..1 through the jump
    const up = 1 - u * 2;
    return { hy: -44, lean: .12 + up * .06, feet: [[-15, -8 - 8 * (1 - Math.abs(up)), .5], [15, -14 - 6 * (1 - Math.abs(up)), -.15]], hands: [[-19, -10 - up * 6], [21, -16 - up * 8]], bend: [1, -1],
      flap: up * 3, flare: 10, hem: 20 - up * 2, front: 4, head: { rot: -.08 * up, wide: true, gy: -Math.max(0, -up) * 2 } };
  },
  duck(ph) {
    const f = i => { const a = ph + i * Math.PI; return [-Math.cos(a) * 11 - 6 + i * 4, -Math.max(0, Math.sin(a)) * 6]; };
    return { hx: -13, hy: -23, torso: 28, lean: 1.12, hem: 15, flare: 6, flap: Math.sin(ph * 2) * 2, feet: [f(0), f(1)], neck: [14, 5], hands: [[20, -13], [18, -15]], bend: [-1, -1], handsFront: true,
      head: { scale: .9, rot: .04 + Math.sin(ph * 2) * .03, look: 1, mouth: 'smirk' } };
  },
  stand(t, o) { o = o || {}; const b = Math.sin(t * 2.2);
    return { hy: -42 + b * .5, lean: 0, feet: [[-8, 0], [9, 0]], hands: o.hands || [[-8, 31], [10, 31]], bend: o.bend || [1, -1], flap: b * .5, flare: 1, hem: 27, head: o.head || {}, handsFront: o.handsFront }; }
};
/* The fall. t in seconds: trip, fly, land face down, one last twitch. */
function drawStumble(c, t) {
  const a = ease((t - .1) / .5) * 1.57, hop = t < .6 ? Math.sin(clamp(t / .6, 0, 1) * Math.PI) * 30 : t < .8 ? Math.sin((t - .6) / .2 * Math.PI) * 6 : 0;
  const lift = 17 * Math.sin(a), k = ease((t - .55) / .2), kick = t > .6 && t < 1 ? Math.sin((t - .6) / .4 * Math.PI) * 16 : t > 1.35 && t < 1.55 ? 5 : 0;
  c.save(); c.translate(0, -hop - lift); c.rotate(a);
  drawMook(c, { hy: -42, lean: .15 * (1 - k), feet: [[-10 - kick, -3 - (1 - k) * 6, .9], [6 - kick * .5, -1, .9 * k]], hands: [[10 + 6 * k, -24], [16 - 6 * k, -26]], bend: [-1, 1], flap: Math.sin(t * 20) * 2 * (1 - k), flare: 4 * (1 - k), hem: 25,
    head: { glasses: t < .16, wide: t < .6, mouth: 'open', rot: .3 * k, down: t > .56 } });
  c.restore();
}

/* ---------- Villagers (all invented) ---------- */
const FOLK = [
  { n: 'baker', s: 1, body: 'tunic', col: '#c9b48a', col2: '#efe3c4', skin: '#dca57c', hair: '#6a3d20', hat: 'puff', hc: '#f0e6cc', prop: 'loaf', round: 1 },
  { n: 'elder', s: .92, body: 'robe', col: '#5d6b74', col2: '#8a949a', skin: '#c98f68', hair: '#e9e2d2', hat: 'hood', hc: '#4b5860', prop: 'cane', beard: 1 },
  { n: 'lady', s: 1.03, body: 'gown', col: '#8c2f2f', col2: '#d2a04c', skin: '#8a5534', hair: '#2a1810', hat: 'hennin', hc: '#c78a3c' },
  { n: 'child', s: .7, body: 'tunic', col: '#4f7a5b', col2: '#c9a45a', skin: '#e2ad86', hair: '#b0672a', hat: 'none', prop: 'goose' },
  { n: 'monk', s: .97, body: 'robe', col: '#6f4a2b', col2: '#d8c08c', skin: '#b87a50', hair: '#4a2c18', hat: 'tonsure', round: 1 },
  { n: 'farmer', s: 1.06, body: 'tunic', col: '#7c6a35', col2: '#a8763c', skin: '#a56b43', hair: '#3b2414', hat: 'straw', hc: '#dcb65c', prop: 'fork' },
  { n: 'weaver', s: .95, body: 'gown', col: '#3f5f7c', col2: '#e6d9b8', skin: '#6d4128', hair: '#1d120c', hat: 'wimple', hc: '#efe6cf', prop: 'basket' }
];
function drawVillager(c, v, t, mood, dir) {
  const s = v.s, ph = t * 7 + v.s * 40, walk = mood === 'walk', cheer = mood === 'cheer', shake = mood === 'shake', w = v.round ? 1.2 : 1;
  c.save(); c.scale(s * (dir || 1), s);
  let bob = walk ? -Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 2 + s * 30) * .7;
  if (cheer) bob = -Math.abs(Math.sin(ph * .8)) * 15;
  const sw = walk ? Math.sin(ph) : 0;
  if (!cheer) { ell(c, 0, 1, 20 * w, 4); c.fillStyle = 'rgba(40,20,10,.25)'; c.fill(); }
  c.translate(0, bob);
  // feet
  for (const k of [-1, 1]) {
    if (v.body === 'tunic') limb(c, 5 * k, -30, 6 * k + sw * 8 * k, -4 - Math.max(0, sw * k) * 5, 15, 15, -1, 6, 5, '#5a4030', '#5a4030');
    ell(c, 7 * k + sw * 8 * k + 2, -2 - Math.max(0, sw * k) * 5, 6.5, 3.4); c.fillStyle = '#3b2417'; c.fill(); outline(c, 1.2);
  }
  // arms behind for shaking heads: hands on hips
  const armC = v.col, y0 = -58, put = (k, hx, hy, b) => { const q = limb(c, 11 * k * w, y0, hx, hy, 14, 14, b, 8, 6.5, armC, armC); ell(c, q[0], q[1], 3.8, 3.8); c.fillStyle = v.skin; c.fill(); outline(c, 1.2); return q; };
  if (v.prop === 'fork' && !cheer) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(24, 0); c.lineTo(24, -92); c.stroke(); c.strokeStyle = '#8a5f34'; c.lineWidth = 2.2; c.stroke(); c.strokeStyle = '#4a4a48'; c.lineWidth = 2; c.beginPath(); c.moveTo(17, -106); c.lineTo(17, -93); c.lineTo(31, -93); c.lineTo(31, -106); c.moveTo(24, -108); c.lineTo(24, -92); c.stroke(); }
  // body
  const hemY = v.body === 'tunic' ? -20 : -3, hw = v.body === 'gown' ? 23 : v.body === 'robe' ? 18 * w : 16 * w;
  c.beginPath(); c.moveTo(-11 * w, -66); c.quadraticCurveTo(0, -71, 11 * w, -66); c.quadraticCurveTo(15 * w, -44, hw + sw, hemY); c.quadraticCurveTo(0, hemY + 5, -hw + sw, hemY); c.quadraticCurveTo(-15 * w, -44, -11 * w, -66); c.closePath();
  const g = c.createLinearGradient(-20, 0, 22, 0); g.addColorStop(0, v.col); g.addColorStop(.62, shade(v.col, 26)); g.addColorStop(1, shade(v.col, -18)); c.fillStyle = g; c.fill(); outline(c, 1.6);
  if (v.body === 'gown') { poly(c, [-5, -62, 5, -62, 9, hemY + 1, -9, hemY + 1]); c.fillStyle = v.col2; c.globalAlpha = .8; c.fill(); c.globalAlpha = 1; }
  c.strokeStyle = v.col2; c.lineWidth = 3; c.beginPath(); c.moveTo(-13 * w, -42); c.quadraticCurveTo(0, -38, 13 * w, -42); c.stroke();
  // head
  const turn = shake ? Math.sin(t * 7.5 + s * 9) * 7 : cheer ? 0 : 4;
  c.save(); c.translate(0, -80); c.rotate(cheer ? Math.sin(ph * .8) * .1 : Math.sin(t * 1.7 + s * 20) * .04);
  if (v.hat === 'wimple' || v.hat === 'hood') { c.beginPath(); c.ellipse(0, 2, 18, 20, 0, 0, TAU); c.fillStyle = v.hc; c.fill(); outline(c, 1.5); }
  else if (v.hat !== 'tonsure') { ell(c, -turn * .3, -2, 15.5, 16); c.fillStyle = v.hair; c.fill(); outline(c, 1.4); }
  ell(c, turn * .3, 1, 13, 14.5); c.fillStyle = v.skin; c.fill(); outline(c, 1.4);
  ell(c, turn - 6, 5, 3, 2); c.fillStyle = 'rgba(200,70,40,.28)'; c.fill(); ell(c, turn + 6, 5, 3, 2); c.fill();
  for (const k of [-1, 1]) {
    const ex = turn + k * 4.6;
    if (cheer) { c.beginPath(); c.arc(ex, 0, 2.6, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); }
    else { ell(c, ex, -1, 1.7, shake ? 1.2 : 2.3); c.fillStyle = INK; c.fill(); }
    c.beginPath(); c.moveTo(ex - 2.6, -6 + (shake ? k * 1.4 : mood === 'wonder' ? -1.5 : 0)); c.lineTo(ex + 2.6, -6 - (shake ? k * 1.4 : mood === 'wonder' ? 1 : 0)); c.strokeStyle = v.hair === '#e9e2d2' ? '#d8d0bd' : v.hair; c.lineWidth = 1.7; c.stroke();
  }
  c.beginPath(); c.moveTo(turn, 0); c.quadraticCurveTo(turn + 4, 4, turn, 4.6); c.strokeStyle = 'rgba(60,25,12,.6)'; c.lineWidth = 1.3; c.stroke();
  if (v.beard) { c.beginPath(); c.moveTo(turn - 9, 6); c.quadraticCurveTo(turn, 5, turn + 9, 6); c.quadraticCurveTo(turn + 6, 26, turn, 29); c.quadraticCurveTo(turn - 7, 24, turn - 9, 6); c.fillStyle = v.hair; c.fill(); outline(c, 1.2); }
  c.beginPath();
  if (cheer) { c.arc(turn, 6.4, 4.4, 0, Math.PI); c.closePath(); c.fillStyle = '#5a1c14'; c.fill(); outline(c, 1); }
  else if (shake) { c.arc(turn, 11.5, 3.6, 3.7, 5.7); outline(c, 1.4); }
  else if (mood === 'wonder') { ell(c, turn, 9, 2.1, 2.6); c.fillStyle = '#5a1c14'; c.fill(); }
  else { c.moveTo(turn - 3, 8.6); c.quadraticCurveTo(turn, 10, turn + 3.4, 8.4); outline(c, 1.3); }
  c.fillStyle = v.hc;
  if (v.hat === 'puff') { c.beginPath(); c.moveTo(-14, -7); c.bezierCurveTo(-26, -26, -6, -32, 0, -25); c.bezierCurveTo(10, -33, 25, -22, 14, -7); c.quadraticCurveTo(0, -11, -14, -7); c.fill(); outline(c, 1.4); }
  if (v.hat === 'straw') { c.beginPath(); c.moveTo(-9, -8); c.quadraticCurveTo(-8, -24, 0, -24); c.quadraticCurveTo(9, -24, 10, -8); c.fill(); outline(c, 1.4); ell(c, 0, -8, 25, 4.6, -.04); c.fillStyle = v.hc; c.fill(); outline(c, 1.4); }
  if (v.hat === 'hennin') { c.beginPath(); c.moveTo(-14, -6); c.lineTo(-15, -48); c.lineTo(9, -11); c.quadraticCurveTo(-3, -13, -14, -6); c.fill(); outline(c, 1.4); c.beginPath(); c.moveTo(-15, -48); c.quadraticCurveTo(-36, -28, -27, 4); c.quadraticCurveTo(-22, -20, -13, -40); c.fillStyle = 'rgba(250,240,215,.75)'; c.fill(); }
  if (v.hat === 'tonsure') { c.beginPath(); c.arc(0, -1, 14.2, 3.3, 4.1); c.lineTo(-5, -8); c.closePath(); c.fillStyle = v.hair; c.fill(); c.beginPath(); c.arc(0, -1, 14.2, 5.3, 6.1); c.lineTo(6, -8); c.closePath(); c.fill(); }
  if (v.hat === 'none') { c.beginPath(); c.moveTo(-13, -3); c.quadraticCurveTo(-8, -18, 4, -14); c.quadraticCurveTo(14, -12, 13, -2); c.quadraticCurveTo(6, -10, -2, -8); c.quadraticCurveTo(-9, -8, -13, -3); c.fillStyle = v.hair; c.fill(); }
  if (v.hat === 'wimple' || v.hat === 'hood') { c.beginPath(); c.moveTo(-15, 2); c.quadraticCurveTo(-13, -19, 1, -18); c.quadraticCurveTo(15, -18, 15, 2); c.quadraticCurveTo(11, -11, 1, -11); c.quadraticCurveTo(-10, -11, -15, 2); c.fillStyle = v.hc; c.fill(); outline(c, 1.2); }
  c.restore();
  // arms
  if (cheer) { put(-1, -24, -84 + Math.sin(ph) * 3, 1); put(1, 24, -84 - Math.sin(ph) * 3, -1); if (v.prop === 'loaf') loaf(c, 24, -92); }
  else if (shake) { put(-1, -14 * w, -38, 1); put(1, 14 * w, -38, -1); }
  else {
    const q = put(1, v.prop === 'fork' ? 24 : v.prop === 'cane' ? 21 : 17, v.prop === 'fork' ? -50 : -44, -1); put(-1, -14 - sw * 4, -36, 1);
    if (v.prop === 'loaf') loaf(c, q[0] + 2, q[1] - 5);
    if (v.prop === 'cane') { c.beginPath(); c.moveTo(q[0] + 1, 1); c.lineTo(q[0], q[1] - 6); outline(c, 4); c.strokeStyle = '#8a5f34'; c.lineWidth = 2; c.stroke(); }
    if (v.prop === 'basket') { c.beginPath(); c.arc(q[0], q[1] + 7, 9, Math.PI, 0); outline(c, 2); rrect(c, q[0] - 11, q[1] + 6, 22, 13, 5); c.fillStyle = '#b78544'; c.fill(); outline(c, 1.4); for (const k of [-5, 1, 6]) { ell(c, q[0] + k, q[1] + 5, 4, 4); c.fillStyle = '#b8452e'; c.fill(); outline(c, 1); } }
    if (v.prop === 'goose') { c.save(); c.translate(q[0] + 3, q[1] - 2); ell(c, 0, 3, 13, 9); c.fillStyle = '#f6efdf'; c.fill(); outline(c, 1.4); c.beginPath(); c.moveTo(8, 0); c.quadraticCurveTo(14, -10, 9, -20); outline(c, 8); c.strokeStyle = '#f6efdf'; c.lineWidth = 5.4; c.stroke(); poly(c, [12, -23, 21, -19, 12, -17]); c.fillStyle = '#d9822b'; c.fill(); outline(c, 1); ell(c, 10, -21, 1.1, 1.1); c.fillStyle = INK; c.fill(); c.restore(); }
  }
  c.restore();
}
function loaf(c, x, y) { ell(c, x, y, 13, 6, -.3); c.fillStyle = '#c98538'; c.fill(); outline(c, 1.4); c.strokeStyle = '#f0c988'; c.lineWidth = 1.5; for (const k of [-5, 0, 5]) { c.beginPath(); c.moveTo(x + k - 1, y + 2 - k * .3); c.lineTo(x + k + 2, y - 3 - k * .3); c.stroke(); } }
function shade(h, d) { const n = parseInt(h.slice(1), 16), f = k => clamp((n >> k & 255) + d, 0, 255); return `rgb(${f(16)},${f(8)},${f(0)})`; }

/* ---------- Rivals. Jump = warm and grounded. Duck = blue and airborne. ---------- */
function shadow(c, w, a) { ell(c, 0, 1, w, w * .16); c.fillStyle = `rgba(40,18,8,${a || .35})`; c.fill(); }
function drawBooks(c, t) {
  shadow(c, 34);
  [[-29, 0, 58, 17, '#a62f22', 0], [-25, 17, 52, 15, '#c98a25', 3], [-27, 32, 50, 14, '#8a2430', -2]].forEach(([x, y, w, h, col, o], i) => {
    c.save(); c.translate(o, -y - h); rrect(c, x, 0, w, h, 4); c.fillStyle = col; c.fill(); outline(c, 2);
    c.fillStyle = '#f3e4bd'; c.fillRect(x + w - 9, 3, 8, h - 6); c.strokeStyle = 'rgba(80,45,20,.5)'; c.lineWidth = .8; for (let k = 5; k < h - 3; k += 3) { c.beginPath(); c.moveTo(x + w - 9, k); c.lineTo(x + w - 1, k); c.stroke(); }
    c.fillStyle = '#f2cd70'; c.fillRect(x + 6, 1.4, 3, h - 2.8); c.fillRect(x + w - 15, 1.4, 3, h - 2.8);
    c.font = '700 10px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['A-H', 'I-Q', 'R-Z'][i], x + w / 2 - 3, h / 2 + .5); c.restore();
  });
}
function drawGlobe(c, t, roll) {
  shadow(c, 27); c.save(); c.translate(0, -25); c.rotate(roll || 0);
  ell(c, 0, 0, 25, 25); const g = c.createRadialGradient(-7, -9, 3, 0, 0, 27); g.addColorStop(0, '#f7dc9a'); g.addColorStop(1, '#c98b3b'); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.fillStyle = '#a63a22';
  c.beginPath(); c.moveTo(-16, -14); c.bezierCurveTo(-4, -24, 6, -15, 0, -7); c.bezierCurveTo(-3, 0, -7, 2, -9, 9); c.bezierCurveTo(-18, 4, -22, -6, -16, -14); c.fill();
  c.beginPath(); c.moveTo(8, -4); c.bezierCurveTo(20, -10, 27, 2, 17, 8); c.bezierCurveTo(14, 16, 8, 20, 6, 10); c.bezierCurveTo(2, 4, 3, 0, 8, -4); c.fill();
  c.strokeStyle = 'rgba(70,35,15,.4)'; c.lineWidth = 1; for (const k of [9, 18]) { ell(c, 0, 0, k, 25); c.stroke(); } c.beginPath(); c.moveTo(-25, 0); c.lineTo(25, 0); c.stroke();
  c.restore(); ell(c, 0, 0, 25, 25); outline(c, 2.4);
  c.fillStyle = '#e0b04a'; for (const k of [-1, 1]) { ell(c, 0, 25 * k, 4, 3); c.fill(); outline(c, 1.4); }
  c.restore();
}
function drawOwl(c, t) {
  shadow(c, 27); rrect(c, -22, -14, 44, 14, 3); c.fillStyle = '#a62f22'; c.fill(); outline(c, 2); c.fillStyle = '#f3e4bd'; c.fillRect(13, -11, 8, 8); c.fillStyle = '#f2cd70'; c.fillRect(-16, -12.6, 3, 11);
  c.save(); c.translate(0, -13);
  c.beginPath(); c.moveTo(-15, -40); c.lineTo(-17, -52); c.lineTo(-7, -46); c.quadraticCurveTo(0, -48, 7, -46); c.lineTo(17, -52); c.lineTo(15, -40); c.bezierCurveTo(22, -22, 17, 0, 0, 0); c.bezierCurveTo(-17, 0, -22, -22, -15, -40); c.closePath(); c.fillStyle = '#a8682c'; c.fill(); outline(c, 2.2);
  ell(c, 0, -13, 11, 12); c.fillStyle = '#edcf94'; c.fill(); c.strokeStyle = '#a8682c'; c.lineWidth = 1.5; for (let y = -19; y < -4; y += 5) for (let x = -5; x < 7; x += 5) { c.beginPath(); c.arc(x, y, 2, .3, 2.8); c.stroke(); }
  const wing = Math.sin(t * 5) * .06; for (const k of [-1, 1]) { c.save(); c.translate(15 * k, -28); c.rotate(-k * (.15 + wing)); ell(c, 0, 10, 5, 13); c.fillStyle = '#7c4519'; c.fill(); outline(c, 1.6); c.restore(); }
  c.rotate(Math.sin(t * 2) * .05);
  for (const k of [-1, 1]) { ell(c, 7.4 * k, -34, 8, 8); c.fillStyle = '#fff6df'; c.fill(); ell(c, 7.4 * k - 2.4, -33, 3, 3.2); c.fillStyle = INK; c.fill();
    c.beginPath(); c.arc(7.4 * k, -34, 8, Math.PI, 0); c.lineTo(7.4 * k + 8, -36); c.quadraticCurveTo(7.4 * k, -34, 7.4 * k - 8, -36); c.closePath(); c.fillStyle = '#a8682c'; c.fill();
    ell(c, 7.4 * k, -34, 8.6, 8.6); outline(c, 3.2); c.strokeStyle = '#f2cd70'; c.lineWidth = 1.7; c.stroke(); }
  poly(c, [-3.4, -30, 3.4, -30, 0, -22]); c.fillStyle = '#e39a2d'; c.fill(); outline(c, 1.3);
  c.restore();
}
function drawDict(c, t) {
  ell(c, 0, 1, 26, 3.6); c.fillStyle = 'rgba(20,30,60,.22)'; c.fill();
  for (let i = 0; i < 2; i++) {
    const y = -96 - i * 46 + Math.sin(t * 6 + i * 2) * 3, f = Math.sin(t * 15 + i * 2.2), x = i ? 5 : -3;
    c.save(); c.translate(x, y); c.scale(1.05, 1.05);
    for (const k of [-1, 1]) { // two covers beat like wings
      c.save(); c.scale(k, 1); const tip = -11 - f * 11;
      c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(17, 2 + tip * .3, 35, tip + 8); c.lineTo(35, tip - 10); c.quadraticCurveTo(17, -16 + tip * .3, 0, -9); c.closePath(); c.fillStyle = '#26508c'; c.fill(); outline(c, 2);
      c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(16, -2 + tip * .3, 31, tip + 3); c.lineTo(31, tip - 12); c.quadraticCurveTo(16, -18 + tip * .3, 0, -12); c.closePath(); c.fillStyle = '#f7ecd0'; c.fill(); outline(c, 1.2);
      c.strokeStyle = 'rgba(60,50,60,.5)'; c.lineWidth = 1; for (const q of [-7, -3]) { c.beginPath(); c.moveTo(4, q); c.quadraticCurveTo(15, q - 6 + tip * .3, 27, tip + q + 2); c.stroke(); } c.restore();
    }
    ell(c, 0, 5, 8, 8); c.fillStyle = '#3a6cb4'; c.fill(); outline(c, 1.6);
    for (const k of [-1, 1]) { ell(c, k * 3 - 1, 4, 2.5, 2.7); c.fillStyle = '#fff'; c.fill(); ell(c, k * 3 - 1.8, 4.4, 1.1, 1.3); c.fillStyle = INK; c.fill(); c.beginPath(); c.moveTo(k * 5.4 - 1, .4 - k * 0); c.lineTo(k * 1 - 1, 2.4); outline(c, 1.4); }
    c.restore();
  }
}
function drawShh(c, t) {
  ell(c, 0, 1, 42, 4); c.fillStyle = 'rgba(20,30,60,.22)'; c.fill();
  c.save(); c.translate(0, Math.sin(t * 3) * 2);
  // librarian, leaning over her own SHHH
  c.save(); c.translate(6, -128);
  c.beginPath(); c.moveTo(-25, 8); c.quadraticCurveTo(-22, -16, 0, -17); c.quadraticCurveTo(22, -16, 25, 8); c.closePath(); c.fillStyle = '#3b4f86'; c.fill(); outline(c, 2);
  ell(c, 6, -47, 9, 8); c.fillStyle = '#8f949c'; c.fill(); outline(c, 1.6); ell(c, 1, -31, 16, 17); c.fill(); outline(c, 1.8); ell(c, -2, -28, 13.4, 14.4); c.fillStyle = '#e3b28d'; c.fill(); outline(c, 1.4);
  for (const k of [-8, 3]) { ell(c, k, -30, 4.8, 4.2); c.fillStyle = '#fff'; c.fill(); outline(c, 1.3); ell(c, k - 1.4, -29.6, 1.5, 1.8); c.fillStyle = INK; c.fill(); }
  c.beginPath(); c.moveTo(-14, -39); c.lineTo(-5, -35.5); c.moveTo(8, -39); c.lineTo(0, -35.5); outline(c, 2);
  ell(c, -4, -19, 2.6, 2.4); c.fillStyle = '#8e3b30'; c.fill(); outline(c, 1);
  limb(c, 17, -4, -4, -8, 13, 13, -1, 8, 7, '#3b4f86', '#3b4f86'); rrect(c, -6, -26, 4.4, 17, 2.2); c.fillStyle = '#e3b28d'; c.fill(); outline(c, 1.2); ell(c, -2, -9, 5, 4.4); c.fill(); outline(c, 1.2);
  c.restore();
  // the SHHH itself
  rrect(c, -49, -124, 98, 50, 13); c.fillStyle = '#1f3f78'; c.fill(); outline(c, 2.6); rrect(c, -44.5, -119.5, 89, 41, 9); c.strokeStyle = '#9cc0ee'; c.lineWidth = 1.6; c.stroke();
  c.font = '700 37px Georgia,"Times New Roman",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f6efd8';
  const wd = c.measureText('SHHH').width; c.save(); c.translate(0, -97.5); c.scale(82 / wd, 1); c.fillText('SHHH', 0, 0); c.restore();
  c.restore();
}
/* A 1503 idea of a lightbulb. */
let glowSprite;
function drawBulb(c, t, r) {
  if (!glowSprite) { glowSprite = document.createElement('canvas'); glowSprite.width = glowSprite.height = 128; const q = glowSprite.getContext('2d'), g = q.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(.4, 'rgba(255,214,90,.42)'); g.addColorStop(1, 'rgba(255,200,60,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); }
  const k = 1 + Math.sin(t * 5) * .08; c.save(); c.scale(r || 1, r || 1); c.drawImage(glowSprite, -44 * k, -46 * k, 88 * k, 88 * k); c.rotate(Math.sin(t * 2.4) * .13);
  c.beginPath(); c.moveTo(-6, 11); c.bezierCurveTo(-6, 4, -15, 2, -15, -8); c.bezierCurveTo(-15, -28, 15, -28, 15, -8); c.bezierCurveTo(15, 2, 6, 4, 6, 11); c.closePath(); c.fillStyle = '#ffe983'; c.fill(); outline(c, 2);
  c.beginPath(); c.moveTo(-4, 9); c.lineTo(-6, -7); c.lineTo(-2, -3); c.lineTo(0, -9); c.lineTo(2, -3); c.lineTo(6, -7); c.lineTo(4, 9); c.strokeStyle = '#c4681a'; c.lineWidth = 1.6; c.stroke();
  ell(c, -7, -13, 2.4, 4.4, .5); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); rrect(c, -6.5, 10, 13, 9, 2.5); c.fillStyle = '#b98a35'; c.fill(); outline(c, 1.8); c.beginPath(); c.moveTo(-6, 14.5); c.lineTo(6, 13.5); outline(c, 1.2);
  c.restore();
}

/* ---------- The world ---------- */
function strokes(c, r, n, x, y, w, h, cols, len, a) { c.lineCap = 'round'; for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, l = len * (.4 + r()); c.strokeStyle = cols[r() * cols.length | 0]; c.globalAlpha = a * (.4 + r() * .6); c.lineWidth = 1 + r() * 2.5; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + l / 2, py + (r() - .5) * 5, px + l, py + (r() - .5) * 4); c.stroke(); } c.globalAlpha = 1; }
function paintSky(c, w, h, gy) {
  let g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#6f9088'); g.addColorStop(.35, '#a9b38c'); g.addColorStop(.68, '#e6cf92'); g.addColorStop(1, '#f6d99a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const sx = w * .68, sy = gy - 285; g = c.createRadialGradient(sx, sy, 10, sx, sy, 330); g.addColorStop(0, 'rgba(255,238,178,.95)'); g.addColorStop(.12, 'rgba(255,226,150,.6)'); g.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  ell(c, sx, sy, 34, 34); c.fillStyle = '#fff0c0'; c.fill();
  const r = rng(7); strokes(c, r, Math.min(900, w * gy / 500 | 0), -40, 0, w + 60, gy - 60, ['#fbe7b4', '#7f9a8c', '#d9b877', '#efe0b0', '#5f847e'], 60, .13);
}
function paintClouds(c, W, h) {
  const r = rng(23); for (let i = 0; i < 7; i++) { const x = (i + r() * .6) * W / 7, y = 40 + r() * (h - 90), s = .6 + r() * .7;
    for (const o of [0, -W]) { c.save(); c.translate(x + o, y); c.scale(s, s); for (const [a, b, q, m, col] of [[0, 10, 80, 13, 'rgba(176,140,100,.3)'], [-26, 0, 34, 16, 'rgba(255,244,214,.62)'], [8, -9, 40, 21, 'rgba(255,248,224,.68)'], [40, 2, 32, 14, 'rgba(255,240,205,.6)'], [4, 7, 74, 8, 'rgba(255,240,205,.55)']]) { ell(c, a + 80, b, q, m); c.fillStyle = col; c.fill(); } c.restore(); } }
}
/* Misty Leonardo mountains and a winding river. y=0 at the top, ground at h. */
function paintFar(c, W, h) {
  const layer = (seed, base, amp, col, col2) => { const r = rng(seed), P = []; const n = 14; for (let i = 0; i < n; i++) P.push(base - r() * amp * (i % 2 ? 1 : .35)); P.push(P[0]);
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, P[0]); for (let i = 0; i < n; i++) { const x0 = i * W / n, x1 = (i + 1) * W / n; c.bezierCurveTo(x0 + W / n * .45, P[i], x1 - W / n * .4, P[i + 1], x1, P[i + 1]); } c.lineTo(W, h); c.closePath();
    const g = c.createLinearGradient(0, base - amp, 0, h); g.addColorStop(0, col); g.addColorStop(1, col2); c.fillStyle = g; c.fill(); };
  layer(11, h - 190, 150, 'rgba(116,146,140,.8)', 'rgba(222,208,154,.7)'); layer(31, h - 130, 90, 'rgba(94,122,104,.85)', 'rgba(206,188,122,.9)');
  c.strokeStyle = 'rgba(190,208,190,.75)'; c.lineCap = 'round'; for (const [lw, o] of [[13, 0], [6, -4]]) { c.lineWidth = lw; if (o) c.strokeStyle = 'rgba(240,236,200,.7)'; c.beginPath(); c.moveTo(W * .3, h - 128); c.bezierCurveTo(W * .42, h - 118, W * .24, h - 102, W * .36, h - 90); c.bezierCurveTo(W * .5, h - 78, W * .3, h - 62, W * .42, h - 40); c.stroke(); }
}
function cypress(c, x, y, h, col) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - h * .2, y - h * .25, x - h * .08, y - h * .8, x, y - h); c.bezierCurveTo(x + h * .08, y - h * .8, x + h * .2, y - h * .25, x, y); c.fillStyle = col; c.fill(); }
function paintHills(c, W, h) {
  for (const o of [0, -W]) { c.save(); c.translate(o, 0);
    const hill = (x, w, y, col) => { c.beginPath(); c.moveTo(x, h); c.bezierCurveTo(x + w * .25, y, x + w * .7, y - 10, x + w, h); c.fillStyle = col; c.fill(); };
    hill(-60, 640, h - 190, '#a5a066'); hill(420, 620, h - 160, '#98965c'); hill(880, 620, h - 215, '#a8a068'); hill(200, 520, h - 110, '#8d8c52');
    // distant town with a dome and bell tower
    c.fillStyle = '#d2b07a'; c.strokeStyle = 'rgba(80,50,30,.5)'; c.lineWidth = 1.5;
    const box = (x, y, w, q) => { c.fillStyle = '#d6b680'; c.fillRect(x, y, w, q); c.strokeRect(x, y, w, q); };
    box(1120, h - 218, 70, 70); c.beginPath(); c.moveTo(1118, h - 218); c.bezierCurveTo(1118, h - 268, 1150, h - 276, 1155, h - 282); c.bezierCurveTo(1160, h - 276, 1192, h - 268, 1192, h - 218); c.closePath(); c.fillStyle = '#b8663f'; c.fill(); c.stroke(); box(1150, h - 296, 10, 15); box(1206, h - 270, 24, 122); poly(c, [1202, h - 270, 1218, h - 298, 1234, h - 270]); c.fillStyle = '#b8663f'; c.fill(); c.stroke();
    for (const [x, w, q] of [[1070, 42, 50], [1240, 50, 44], [1036, 30, 36]]) { box(x, h - 146 - q, w, q); poly(c, [x - 4, h - 146 - q, x + w / 2, h - 164 - q, x + w + 4, h - 146 - q]); c.fillStyle = '#bb6f48'; c.fill(); c.stroke(); }
    const r = rng(5); for (let i = 0; i < 26; i++) { const x = r() * W; cypress(c, x, h - 60 - r() * 60, 40 + r() * 46, r() < .5 ? '#5e6f45' : '#6d7a4a'); }
    for (let i = 0; i < 22; i++) { ell(c, r() * W, h - 50 - r() * 60, 16 + r() * 16, 11 + r() * 8); c.fillStyle = r() < .5 ? '#7c8349' : '#6f7a48'; c.fill(); }
    c.restore(); }
  const g = c.createLinearGradient(0, h - 200, 0, h); g.addColorStop(0, 'rgba(246,217,154,.12)'); g.addColorStop(1, 'rgba(246,217,154,.62)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, W, h); strokes(c, rng(9), 260, 0, h - 230, W, 230, ['#f3dca0', '#6f7f4d', '#c79a58'], 26, .16); c.globalCompositeOperation = 'source-over';
}
function house(c, x, y, w, h, k) {
  const R = rng(k * 97 + 13), wall = ['#ecd9ae', '#dfae78', '#e6c48e', '#d99a72', '#efe0bd'][k % 5], roof = ['#a9502f', '#b5613a', '#94452c'][k % 3]; c.strokeStyle = 'rgba(66,36,20,.75)'; c.lineWidth = 2; c.lineJoin = 'round';
  const top = y - h, rh = 34 + R() * 26, gable = k % 2;
  if (k % 3 === 0) { c.fillStyle = '#b98a68'; c.fillRect(x + w * .7, top - rh - 8, 15, rh); c.strokeRect(x + w * .7, top - rh - 8, 15, rh); }
  c.fillStyle = wall; c.fillRect(x, top, w, h); c.strokeRect(x, top, w, h);
  if (gable) { poly(c, [x, top, x + w / 2, top - rh - 12, x + w, top]); c.fillStyle = wall; c.fill(); c.strokeStyle = 'rgba(66,36,20,.75)'; c.stroke(); c.lineWidth = 11; c.strokeStyle = 'rgba(66,36,20,.8)'; const q = () => { c.beginPath(); c.moveTo(x - 9, top + 5); c.lineTo(x + w / 2, top - rh - 15); c.lineTo(x + w + 9, top + 5); c.stroke(); }; q(); c.lineWidth = 8; c.strokeStyle = roof; q(); }
  else { poly(c, [x - 9, top + 3, x + 8, top - rh, x + w - 8, top - rh, x + w + 9, top + 3]); c.fillStyle = roof; c.fill(); c.stroke(); c.strokeStyle = 'rgba(80,30,15,.35)'; c.lineWidth = 1.5; for (let yy = top - rh + 9; yy < top; yy += 9) { c.beginPath(); for (let xx = x; xx < x + w - 5; xx += 9) c.arc(xx + 4, yy, 4.5, 0, Math.PI); c.stroke(); } }
  c.strokeStyle = 'rgba(66,36,20,.75)'; c.lineWidth = 2;
  if (k % 5 === 0 || k % 5 === 4) { c.strokeStyle = '#8a5a38'; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 3, top + h * .46); c.lineTo(x + w - 3, top + h * .46); c.moveTo(x + 4, top); c.lineTo(x + 4, y); c.moveTo(x + w - 4, top); c.lineTo(x + w - 4, y); c.moveTo(x + 5, top + h * .46); c.lineTo(x + w * .26, top + 4); c.moveTo(x + w - 5, top + h * .46); c.lineTo(x + w * .74, top + 4); c.stroke(); c.lineWidth = 2; }
  const win = (a, b, s) => { c.strokeStyle = 'rgba(66,36,20,.8)'; rrect(c, a - 9 * s, b, 18 * s, 24 * s, 8 * s); c.fillStyle = '#6b5440'; c.fill(); c.stroke(); c.fillStyle = k % 2 ? '#6f8260' : '#9c5a3c'; c.fillRect(a - 18 * s, b + 1, 8 * s, 22 * s); c.fillRect(a + 10 * s, b + 1, 8 * s, 22 * s); c.fillStyle = '#b5683f'; c.fillRect(a - 12 * s, b + 24 * s, 24 * s, 4); };
  win(x + w * .3, top + 13, 1); win(x + w * .7, top + 13, 1); if (gable) { ell(c, x + w / 2, top - rh * .35, 7, 8); c.fillStyle = '#6b5440'; c.fill(); c.stroke(); }
  const dx = x + w * (k % 2 ? .34 : .66), dh = Math.min(56, h * .5); c.beginPath(); c.moveTo(dx - 15, y); c.lineTo(dx - 15, y - dh + 14); c.arc(dx, y - dh + 14, 15, Math.PI, 0); c.lineTo(dx + 15, y); c.closePath(); c.fillStyle = '#7b4d2e'; c.fill(); c.strokeStyle = 'rgba(66,36,20,.8)'; c.stroke();
  const ax = x + w * (k % 2 ? .74 : .28); if (k % 3 === 1) { c.fillStyle = '#6b5440'; c.fillRect(ax - 21, y - 44, 42, 30); for (let i = 0; i < 6; i++) { poly(c, [ax - 27 + i * 9, y - 48, ax - 18 + i * 9, y - 48, ax - 18 + i * 9, y - 36, ax - 27 + i * 9, y - 36]); c.fillStyle = i % 2 ? '#efe0bd' : '#b5553a'; c.fill(); } } else win(ax, y - 42, .85);
}
function paintVillage(c, W, h) {
  for (const o of [0, -W]) { c.save(); c.translate(o, 0); const r = rng(3); let x = 10, k = 0;
    while (x < W - 60) { const w = Math.min(96 + r() * 58, W - x - 6), q = 108 + r() * 62; if (w > 60) house(c, x, h, w, q, k); x += w + (r() < .3 ? 46 : 8); if (k % 4 === 2) cypress(c, x - 20, h, 130, '#6f7a48'); k++; }
    // bunting
    c.strokeStyle = 'rgba(80,45,25,.7)'; c.lineWidth = 1.5; for (const a of [120, 760]) { c.beginPath(); c.moveTo(a, h - 160); c.quadraticCurveTo(a + 115, h - 118, a + 230, h - 165); c.stroke(); for (let i = 1; i < 9; i++) { const t = i / 9, X = a + 230 * t, Y = (1 - t) * (1 - t) * (h - 160) + 2 * t * (1 - t) * (h - 118) + t * t * (h - 165); poly(c, [X - 6, Y, X + 6, Y, X, Y + 14]); c.fillStyle = ['#b5553a', '#dfb45a', '#7c8a5a'][i % 3]; c.fill(); } }
    c.restore(); }
  // sun-bleached haze keeps the village behind the action
  c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, h - 240, 0, h); g.addColorStop(0, 'rgba(248,222,164,.2)'); g.addColorStop(1, 'rgba(250,226,172,.58)'); c.fillStyle = g; c.fillRect(0, 0, W, h); strokes(c, rng(77), 380, 0, 0, W, h, ['#fff0c8', '#a8693f', '#d9a765'], 18, .13); c.globalCompositeOperation = 'source-over';
}
/* Road and bank. Mook's feet are 16 below the top of this layer. */
function paintGround(c, W, h) {
  let g = c.createLinearGradient(0, 0, 0, 62); g.addColorStop(0, '#c39c63'); g.addColorStop(.3, '#d5b077'); g.addColorStop(1, '#a87d4a'); c.fillStyle = g; c.fillRect(0, 0, W, 62);
  c.fillStyle = '#8b8a50'; c.fillRect(0, 0, W, 5); const r = rng(51);
  for (const o of [0, -W]) { const q = rng(8); for (let i = 0; i < 95; i++) { const row = i % 5, y = 13 + row * 10, s = .7 + row * .13; ell(c, q() * W + o, y + q() * 5, 13 * s + q() * 6, 3.6 * s + q()); c.fillStyle = ['rgba(238,208,150,.5)', 'rgba(150,108,62,.38)', 'rgba(196,158,102,.6)'][q() * 3 | 0]; c.fill(); c.strokeStyle = 'rgba(96,60,32,.28)'; c.lineWidth = 1; c.stroke(); } }
  g = c.createLinearGradient(0, 56, 0, 420); g.addColorStop(0, '#7c7a40'); g.addColorStop(.25, '#5f6335'); g.addColorStop(1, '#2f2f1c'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 62); for (let x = 0; x <= W; x += 10) c.lineTo(x, 60 + Math.sin(x / W * TAU * 9) * 2.5 + Math.sin(x / W * TAU * 23) * 1.5); c.lineTo(W, h); c.fill();
  c.beginPath(); for (let x = 0; x <= W; x += 10) c.lineTo(x, 60 + Math.sin(x / W * TAU * 9) * 2.5 + Math.sin(x / W * TAU * 23) * 1.5); c.strokeStyle = 'rgba(52,44,20,.65)'; c.lineWidth = 2; c.stroke();
  for (const o of [0, -W]) { const q = rng(19); for (let i = 0; i < 230; i++) { const x = q() * W + o, y = 66 + Math.pow(q(), 1.3) * Math.max(20, h - 60), s = 1 + (y - 60) / 260; c.strokeStyle = ['#a09a52', '#878a48', '#4a5029', '#b8a75c'][q() * 4 | 0]; c.globalAlpha = .55; c.lineWidth = 1.4 * s; for (const k of [-4, 0, 4]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * .5, y - 6 * s, x + k * s, y - 11 * s); c.stroke(); } c.globalAlpha = 1; if (i % 9 === 0) for (let p = 0; p < 5; p++) { ell(c, x + Math.cos(p * 1.257) * 3 * s, y - 13 * s + Math.sin(p * 1.257) * 3 * s, 2 * s, 2 * s); c.fillStyle = i % 2 ? '#e9d9ad' : '#b9543a'; c.fill(); } } }
}

/* ---------- Mook's framed portrait (title screen, link preview) ---------- */
function drawPortrait(c, w, h) { // paints into 0,0,w,h
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); const s = w / 200; c.scale(s, s); const H = h / s;
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f7a52'); g.addColorStop(.3, '#c0a95c'); g.addColorStop(.42, '#a89a55'); g.addColorStop(1, '#3a2c18'); c.fillStyle = g; c.fillRect(0, 0, 200, H);
  const r = rng(12); // trees, river, winding path
  for (const [y, col, n, m] of [[92, '#808a58', 17, 22], [114, '#5a6842', 15, 18]]) { c.fillStyle = col; c.globalAlpha = .85; for (let i = 0; i < n; i++) { const x = i * 200 / n + r() * 5, q = m * (.5 + r()); c.beginPath(); c.moveTo(x - 13, y + 16); c.bezierCurveTo(x - 9, y - q * .7, x - 3, y - q, x, y - q); c.bezierCurveTo(x + 6, y - q, x + 10, y - q * .4, x + 14, y + 16); c.fill(); } c.fillRect(0, y + 8, 200, 60); } c.globalAlpha = 1;
  c.fillStyle = '#75898a'; c.beginPath(); c.moveTo(0, 128); c.bezierCurveTo(30, 118, 50, 122, 74, 116); c.bezierCurveTo(60, 130, 40, 138, 0, 140); c.fill();
  c.fillStyle = '#9a8a44'; c.fillRect(0, 146, 200, 60); c.fillStyle = '#4f5a34'; ell(c, 180, 142, 50, 14); c.fill(); c.strokeStyle = '#a4502a'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 184); c.bezierCurveTo(40, 178, 10, 160, 44, 152); c.moveTo(200, 176); c.bezierCurveTo(176, 170, 190, 158, 168, 152); c.stroke(); c.strokeStyle = '#d2a456'; c.lineWidth = 3; c.stroke();
  strokes(c, r, 240, 0, 0, 200, 200, ['#e2c778', '#4c5a3a', '#8b8650'], 12, .16);
  // body, facing the viewer's left like the painting
  c.translate(200, 0); c.scale(-1, 1); const M = MOOK;
  c.beginPath(); c.moveTo(76, 128); c.bezierCurveTo(48, 140, 22, 150, 12, 200); c.lineTo(-6, H + 5); c.lineTo(200, H + 5); c.bezierCurveTo(196, 210, 176, 150, 140, 138); c.lineTo(122, 126); c.closePath(); g = c.createLinearGradient(0, 130, 160, H); g.addColorStop(0, '#46382a'); g.addColorStop(.5, '#2b211a'); g.addColorStop(1, '#17100b'); c.fillStyle = g; c.fill(); outline(c, 1.4);
  // neck and chest
  c.beginPath(); c.moveTo(80, 96); c.lineTo(80, 122); c.quadraticCurveTo(74, 130, 62, 136); c.bezierCurveTo(74, 164, 126, 166, 140, 142); c.quadraticCurveTo(121, 132, 119, 122); c.lineTo(119, 96); c.closePath(); g = c.createRadialGradient(106, 148, 4, 100, 130, 48); g.addColorStop(0, '#dc9c50'); g.addColorStop(.6, '#b87539'); g.addColorStop(1, '#6d3a1a'); c.fillStyle = g; c.fill();
  c.beginPath(); c.moveTo(80, 104); c.bezierCurveTo(90, 124, 110, 124, 119, 106); c.lineTo(119, 96); c.lineTo(80, 96); c.fillStyle = 'rgba(60,28,10,.45)'; c.fill();
  // gathered bodice and embroidered band
  c.beginPath(); c.moveTo(61, 136); c.bezierCurveTo(74, 166, 126, 168, 141, 142); c.lineTo(152, 190); c.quadraticCurveTo(110, 206, 60, 190); c.closePath(); c.fillStyle = '#3d3423'; c.fill(); c.lineWidth = .8; for (let i = 0; i < 26; i++) { const x = 66 + i * 3; const y = 146 + 14 * Math.sin((x - 60) / 82 * Math.PI); c.strokeStyle = i % 2 ? '#76683e' : '#1e1710'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 4, y + 14, x + (r() - .5) * 5, y + 26 + r() * 10); c.stroke(); }
  const band = () => { c.beginPath(); c.moveTo(61, 137); c.bezierCurveTo(74, 166, 126, 168, 141, 143); c.stroke(); }; c.strokeStyle = INK; c.lineWidth = 6; band(); c.strokeStyle = '#7d6a38'; c.lineWidth = 4.4; band(); c.strokeStyle = '#d0b062'; c.lineWidth = 1.4; c.setLineDash([2.2, 1.8]); band(); c.setLineDash([]);
  // sash
  c.beginPath(); c.moveTo(48, 142); c.bezierCurveTo(74, 150, 104, 176, 128, 212); c.lineTo(104, 214); c.bezierCurveTo(84, 184, 56, 170, 26, 166); c.closePath(); g = c.createLinearGradient(50, 140, 70, 190); g.addColorStop(0, '#8d7b4a'); g.addColorStop(1, '#3a301e'); c.fillStyle = g; c.fill(); c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? 'rgba(200,176,110,.5)' : 'rgba(20,12,6,.5)'; c.beginPath(); c.moveTo(45 - i * 3, 146 + i * 3.4); c.bezierCurveTo(72 - i * 2, 156 + i * 3, 98 - i * 2, 178 + i * 3, 125 - i * 4, 212); c.stroke(); }
  // folded arms and hands
  const sleeve = (x1, y1, x2, y2, x3, y3) => { c.lineCap = 'round'; for (const [lw, col] of [[33, INK], [30, '#6e4e20'], [20, '#8f682b']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(x2, y2, x3, y3); c.stroke(); } for (let i = 1; i < 15; i++) { const t = i / 15, X = (1 - t) ** 2 * x1 + 2 * t * (1 - t) * x2 + t * t * x3, Y = (1 - t) ** 2 * y1 + 2 * t * (1 - t) * y2 + t * t * y3; c.strokeStyle = i % 2 ? 'rgba(226,182,96,.65)' : 'rgba(50,28,10,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X - 4, Y - 13); c.quadraticCurveTo(X + 5, Y, X - 3, Y + 13); c.stroke(); } };
  const mit = (x, y, d, n) => { c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(.16); const q = c.createLinearGradient(0, -12, 0, 14); q.addColorStop(0, '#d8964c'); q.addColorStop(1, '#8a4d22');
    for (let i = n; i >= 0; i--) { c.lineCap = 'round'; const ex = 45 - i * 3.4, ey = -5 + i * 6.6; c.beginPath(); c.moveTo(16, -4 + i * 4); c.quadraticCurveTo(30, -6 + i * 5, ex, ey); c.strokeStyle = 'rgba(70,32,12,.9)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = q; c.lineWidth = 6.4; c.stroke(); }
    c.beginPath(); c.moveTo(-10, -9); c.bezierCurveTo(4, -15, 22, -12, 25, -3); c.bezierCurveTo(26, 8, 18, 15, 4, 13); c.lineTo(-10, 10); c.closePath(); c.fillStyle = q; c.fill(); c.strokeStyle = 'rgba(70,32,12,.55)'; c.lineWidth = 1; c.stroke(); c.restore(); };
  const ay = H - 34; sleeve(22, ay - 34, 26, ay + 12, 66, ay + 8); mit(84, ay + 8, 1, 3); sleeve(184, ay - 36, 184, ay - 4, 146, ay - 8); mit(130, ay - 7, -1, 3);
  drawAt(c, 97, 72, () => { c.scale(1.72, 1.72); drawHead(c, { detail: 1, rot: .02 }); });
  c.setTransform(c.getTransform()); c.restore();
  // varnish and craquelure
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); g = c.createRadialGradient(w * .5, h * .38, w * .2, w * .5, h * .45, h * .75); g.addColorStop(0, 'rgba(255,200,90,.08)'); g.addColorStop(1, 'rgba(30,14,4,.6)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(40,20,8,.13)'; c.lineWidth = Math.max(.5, s * .3); const q = rng(66); for (let i = 0; i < 170; i++) { let x = q() * w, y = q() * h, a = q() * TAU; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (q() - .5) * 2; x += Math.cos(a) * 7 * s; y += Math.sin(a) * 7 * s; c.lineTo(x, y); } c.stroke(); } c.restore();
}
function drawFramed(c, x, y, w, h) { // x,y,w,h is the outside of the frame
  const f = w * .11; c.save(); c.translate(x, y); c.shadowColor = 'rgba(20,8,0,.55)'; c.shadowBlur = w * .06; c.shadowOffsetY = w * .025; c.fillStyle = '#6b4514'; c.fillRect(0, 0, w, h); c.shadowColor = 'transparent';
  const bevel = (a, b, cols) => { const P = [[a, a, w - a, a, w - b, b, b, b], [w - a, a, w - a, h - a, w - b, h - b, w - b, b], [w - a, h - a, a, h - a, b, h - b, w - b, h - b], [a, h - a, a, a, b, b, b, h - b]]; P.forEach((p, i) => { poly(c, p); c.fillStyle = cols[i]; c.fill(); }); };
  bevel(0, f * .25, ['#f3d27e', '#a8752a', '#7a4e16', '#d3a146']); bevel(f * .25, f * .72, ['#b07c2c', '#d9a94e', '#edc66c', '#96661f']); bevel(f * .72, f, ['#8a5c1c', '#f0cc78', '#f7dc94', '#75490f']);
  c.fillStyle = 'rgba(255,232,160,.75)'; const n = 13, m = Math.round(n * h / w); for (let i = 1; i < n; i++) for (const Y of [f * .48, h - f * .48]) { ell(c, i * w / n, Y, f * .13, f * .1); c.fill(); } for (let i = 1; i < m; i++) for (const X of [f * .48, w - f * .48]) { ell(c, X, i * h / m, f * .1, f * .13); c.fill(); }
  for (const [X, Y] of [[0, 0], [w, 0], [w, h], [0, h]]) { c.save(); c.translate(X ? X - f * .5 : f * .5, Y ? Y - f * .5 : f * .5); for (let k = 0; k < 8; k++) { c.rotate(TAU / 8); ell(c, f * .34, 0, f * .26, f * .15); c.fillStyle = k % 2 ? '#e9bd5e' : '#c08f38'; c.fill(); c.strokeStyle = 'rgba(80,45,10,.6)'; c.lineWidth = f * .03; c.stroke(); } ell(c, 0, 0, f * .17, f * .17); c.fillStyle = '#fbe6a4'; c.fill(); c.restore(); }
  c.translate(f, f); drawPortrait(c, w - 2 * f, h - 2 * f); c.strokeStyle = 'rgba(30,12,0,.7)'; c.lineWidth = f * .08; c.strokeRect(0, 0, w - 2 * f, h - 2 * f); c.restore();
}
