// Inès : des morceaux vectoriels (sprites.js) et des membres articulés, dessinés en direct.
const INK = '#0d1230', C2 = { jk: '#2f4a96', jks: '#1f2f6b', cuff: '#1f2f6b', cuffs: '#16214f', pt: '#59617f', pts: '#3d4362', rim: '#5ff0e0' };
const SKINS = [
  { name: 'Bleu nuit', cost: 0, c: ['#2f4a96', '#1f2f6b', '#16214f'] },
  { name: 'Safran', cost: 300, c: ['#f2a23c', '#c4712a', '#8f4d22'] },
  { name: 'Menthe', cost: 800, c: ['#2f9e8f', '#1d6b69', '#124a4d'] },
  { name: 'Grenade', cost: 1500, c: ['#b8405a', '#7d2744', '#561a33'] }
];
if (!TH.nuit) { TENUES.forEach(([name, ...c], i) => Object.assign(SKINS[i], { name, c })); C2.pt = '#5b9dff'; C2.pts = '#2f63d6'; }
function wear(i) { const c = SKINS[i].c; C2.jk = c[0]; C2.jks = C2.cuff = c[1]; C2.cuffs = c[2]; }
const mix = (a, b, k) => a + (b - a) * k;
// Points clés en unités du dessin : épaules, coudes, poignets. Angles en radians, 0 = vers le bas, positif = vers l'avant.
const idlePose = t => ({ th: [.16, -.14], kn: [.06, .06], aB: -.5, eB: .95, aA: .55, eA: 2.35, phone: 1, lean: 0, ear: Math.sin(t * 2) * .02, tail: Math.sin(t * 2) * .05, head: .03 });
const L1 = 245, L2 = 235, HIP = [[528, 800], [488, 800]], SH = [[405, 535], [612, 535]];
const jn = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
function legs(P) { return HIP.map((h, i) => { const k = jn(h, P.th[i], L1), sa = P.th[i] - P.kn[i]; return { h, k, f: jn(k, sa, L2), rot: clamp(P.kn[i] * .75 - Math.max(0, P.th[i]) * .35 - .12, -.3, 1) }; }); }
// Capsule effilée entre deux points
function cap(g, a, b, ra, rb) { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), h = Math.PI / 2; g.moveTo(a[0] + Math.cos(an + h) * ra, a[1] + Math.sin(an + h) * ra); g.arc(a[0], a[1], ra, an + h, an + h + Math.PI); g.arc(b[0], b[1], rb, an - h, an + h); g.closePath(); }
function limb(g, sil, a, b, c, r, col, sh, rim) {
  const go = (k, dx, dy) => { g.beginPath(); const m = p => [p[0] + dx, p[1] + dy]; cap(g, m(a), m(b), r[0] * k, r[1] * k); cap(g, m(b), m(c), r[1] * k, r[2] * k); };
  if (sil) { go(1, 0, 0); g.fillStyle = g.strokeStyle = INK; g.lineWidth = 20; g.stroke(); g.fill(); return; }
  go(1, 0, 0); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.fillStyle = rim || sh; g.fill();
  if (rim) { go(.9, -3, -1); g.fillStyle = sh; g.fill(); }
  go(.74, -r[1] * .24, -3); g.fillStyle = col; g.fill();
}
// spr(nom, x, y) dessine un morceau à sa place d'origine. o : {pose, blink, x, y, s, air}
function drawInes(g, o) {
  const P = o.pose, L = legs(P), low = Math.max(...L.map(l => l.f[1] + 96 * Math.cos(l.rot) * .92 + Math.max(0, l.rot) * 40)), face = o.calm ? 'hCalm' : 'hFace';
  g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s); g.translate(-510, -low);
  const rot = (cx, cy, a, f) => { g.save(); g.translate(cx, cy); g.rotate(a); g.translate(-cx, -cy); f(); g.restore(); };
  const at = (p, a, f) => { g.save(); g.translate(p[0], p[1]); g.rotate(a); f(); g.restore(); };
  for (const sil of [1, 0]) {
    const S = n => put(g, sil ? n + '_s' : n), up = f => rot(510, 800, P.lean, f);
    const arm = (sh, a, e, hand) => { const el = jn(sh, a, 158), w = jn(el, a + e, 128), ha = a + e, c1 = jn(w, ha, -8), c2 = jn(w, ha, 12); at(jn(w, ha, 6), hand === 'phone' ? -ha + Math.PI + .12 : -ha, () => S(hand)); limb(g, sil, sh, el, w, [38, 32, 25], C2.jk, C2.jks, C2.rim); limb(g, sil, c1, w, c2, [28, 28, 28], C2.cuff, C2.cuffs); };
    const leg = (l, rim) => { limb(g, sil, l.h, l.k, l.f, [52, 40, 27], C2.pt, C2.pts, rim); at(l.f, l.rot, () => S('shoe')); };
    up(() => { S('bag'); arm(SH[0], P.aB, P.eB, 'hand'); });
    leg(L[1]); leg(L[0], C2.rim);
    up(() => { S('torso'); arm(SH[1], P.aA, P.eA, P.phone > .5 ? 'phone' : 'hand'); S('col'); rot(510, 450, P.head, () => { rot(470, 235, P.tail * 1.6, () => S('pony')); S(face); }); });
  }
  g.restore();
}

// Inès de dos, pour la course. o : {x, y, s, ph (foulée), m: 'run' | 'air' | 'slide' | 'stop', lean, lit (casque allumé), t}
function drawBack(g, o) {
  const { ph, m, t } = o, sl = m === 'slide', air = m === 'air', stop = m === 'stop', bob = m === 'run' ? Math.abs(Math.sin(ph)) * 26 : 0, sw = Math.sin(ph);
  g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s); g.rotate(o.lean || 0); g.translate(-510, -1390 + (sl ? 0 : -bob));
  const at = (p, a, f) => { g.save(); g.translate(p[0], p[1]); g.rotate(a); f(); g.restore(); }, rot = (cx, cy, a, f) => { g.save(); g.translate(cx, cy); g.rotate(a); g.translate(-cx, -cy); f(); g.restore(); };
  const drop = sl ? 415 : 0, tilt = sl ? -.12 : m === 'run' ? sw * .035 : 0;
  for (const sil of [1, 0]) {
    const S = n => put(g, sil ? n + '_s' : n);
    const leg = i => {
      const d = i ? 1 : -1, hx = 510 + d * 48, k = stop ? 0 : air ? (i ? .85 : .5) : Math.max(0, i ? sw : -sw);
      if (sl) { const f = [510 + d * 190, 1330 - i * 30]; limb(g, sil, [hx, 1230], [hx + d * 80, 1235], f, [50, 40, 27], C2.pt, C2.pts); return at(f, d * -.35, () => S('heel')); }
      const kn = [hx + d * (6 + k * 20), 1050 - k * 38], f = [hx + d * (4 + k * 8), 1288 + (stop ? 0 : bob * (k ? 0 : 1)) - k * 215];
      limb(g, sil, [hx, 812], kn, f, [54, 42, 28], C2.pt, C2.pts, i ? C2.rim : null);
      if (k > .32) { g.save(); g.translate(f[0], f[1] + 8); g.scale(1, .55 + k * .4); S('sole'); g.restore(); } else at(f, 0, () => S('heel'));
    };
    // k : -1 main devant, 1 main derrière
    const arm = i => {
      const d = i ? 1 : -1, k = stop ? 0 : (i ? -sw : sw), sh = [510 + d * 104, 538]; let el, w, a;
      if (sl) { el = [sh[0] + d * 105, 640 - i * 90]; w = [el[0] + d * 95, i ? 470 : 800]; a = i ? Math.PI - .5 : .5; } else if (air) { el = [sh[0] + d * 118, 590]; w = [el[0] + d * 62, 480]; a = Math.PI - d * .5; }
      else if (stop) { el = [sh[0] + d * 42, 672]; w = [sh[0] + d * 30, 800]; a = d * .08; } else { el = [sh[0] + d * (62 + k * 14), 660 - k * 22]; w = [sh[0] + d * (48 - k * 22), 640 + k * 130]; a = k > -.2 ? d * .2 : Math.PI - d * .2; }
      const u = [el[0] - w[0], el[1] - w[1]], l = Math.hypot(...u) || 1, c = [w[0] + u[0] / l * 14, w[1] + u[1] / l * 14]; at(w, a, () => S('hand')); limb(g, sil, sh, el, w, [40, 34, 26], C2.jk, C2.jks, i ? C2.rim : null); limb(g, sil, c, w, w, [29, 29, 29], C2.cuff, C2.cuffs);
    };
    const up = f => { g.save(); g.translate(0, drop); rot(510, 800, tilt, f); g.restore(); }, front = i => !sl && !air && !stop && (i ? -sw : sw) < 0;
    if (sl) { leg(1); leg(0); }
    up(() => { for (const i of [0, 1]) if (front(i)) arm(i); });
    if (!sl) { const a = sw > 0 ? 1 : 0; leg(1 - a); leg(a); }
    up(() => {
      S('bTorso'); for (const i of [0, 1]) if (!front(i)) arm(i); S('bBag');
      rot(510, 450, (o.lean || 0) * -.6 + (sl ? .1 : 0), () => { S('hHead'); S(o.lit ? 'casqueOn' : 'casque'); rot(510, 235, (sl ? .5 : air ? .25 : 0) + Math.sin(t * 9) * (stop ? .03 : .15) - (o.lean || 0) * 2.2, () => S('bPony')); });
    });
  }
  g.restore();
}
