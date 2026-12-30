// Moteur : course à 3 voies en 2D avec perspective. La route est dans route.js, Inès dans ines.js, les dessins dans sprites.js.
const $ = id => document.getElementById(id), cv = $('c'), ctx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, nb = t => t.replace(/ ([!?:])/g, '\u00a0$1'), buzz = n => { try { navigator.vibrate?.(n); } catch { } };
const save = { tiles: 0, best: 0, skin: 0, own: [0], tuto: false, day: '', ...store.get('cva3', {}) }, keep = () => store.set('cva3', save);
if (!SKINS[save.skin]) save.skin = 0; wear(save.skin);
let VW = 440, VH = 880, S = 1, T = 0, ready = false;
const G = { state: 'title', d: 0, v: 0, fx: [], says: [] };

// ---------- Dessins préparés une fois à la bonne taille
const IM = {}, CA = {}, BODY = n => /^(h[A-Z]|pony|casque|torso|col$|bag|hand|phone|shoe|b[A-Z]|heel|sole)/.test(n);
const JACKET = ['torso', 'col', 'bTorso'], load = (n, svg) => new Promise(r => { const s = SPR[n], i = new Image(s[2], s[3]); i.onload = () => { IM[n] = i; r(); }; i.onerror = r; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); });
const tint = (n, k) => paint(JACKET.includes(n) ? SPR[n][4].replaceAll('#2f4a96', SKINS[k].c[0]).replaceAll('#1f2f6b', SKINS[k].c[1]) : SPR[n][4], n);
function raster(only) { for (const n of only || Object.keys(IM)) { const [, , w, h] = SPR[n], k = BODY(n) ? Math.min(1, S * .26) : Math.min(2.4, S * (n === 'far' ? 1 : 1.7)), c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); c.getContext('2d').drawImage(IM[n], 0, 0, c.width, c.height); CA[n] = c; } }
const put = (g, n, x = 0, y = 0) => { const s = SPR[n]; if (CA[n]) g.drawImage(CA[n], x + s[0], y + s[1], s[2], s[3]); };
Promise.all(Object.keys(SPR).map(n => load(n, tint(n, save.skin)))).then(() => { raster(); ready = true; $('play').disabled = false; $('play').textContent = 'Jouer'; document.querySelectorAll('.ic').forEach(icon); });
async function dress(i) { save.skin = i; keep(); wear(i); await Promise.all(JACKET.map(n => load(n, tint(n, i)))); raster(JACKET); }
function icon(c, n) { n = typeof n === 'string' ? n : c.dataset.i; const s = SPR[n], k = 96 / Math.max(s[2], s[3]); c.width = c.height = 96; c.getContext('2d').drawImage(IM[n], (96 - s[2] * k) / 2, (96 - s[3] * k) / 2, s[2] * k, s[3] * k); return c; }

// ---------- Caméra : P(x, y, z) donne [écran x, écran y, échelle en px par mètre]
let S0, F, HY, CH; const D = 6; let FAR = 84; let camX = 0, camY = 0, bend = 0, rz;
let sharp = 1, slowT = 0, slowN = 0; // téléphone lent : on baisse la finesse de l'image, pas la vitesse
function resize() {
  const d = Math.max(.75, Math.min(window.devicePixelRatio || 1, 2) * sharp), w = innerWidth, h = innerHeight; cv.width = w * d; cv.height = h * d; VH = Math.max(500, 440 * h / w); VW = VH * w / h; S = h * d / VH;
  const tall = h > w; S0 = tall ? Math.min(VW / 7, VH * .1) : VH * .115; F = S0 * D; HY = VH * (tall ? .33 : .3); CH = (VH * (tall ? .765 : .84) - HY) / S0; if (ready) { clearTimeout(rz); rz = setTimeout(raster, 120); }
}
addEventListener('resize', resize); resize();
const CV = .0021; function P(x, y, z) { const s = F / (z + D), q = z > 0 ? z * z : 0; return [VW / 2 + (x - camX + bend * q) * s, HY + (CH + camY - y + q * CV) * s, s]; }
const LX = l => (l - 1) * LW;

// ---------- Commandes : glisser, double appui, clavier
const typing = e => e.target.tagName === 'INPUT'; let sw = null, tap = -1;
const act = { left: () => move(-1), right: () => move(1), up: jump, down: roll };
addEventListener('keydown', e => {
  if (typing(e)) return; const btn = e.target.tagName === 'BUTTON', c = e.code; if (/Arrow|Space/.test(c) && (!btn || G.state === 'run')) e.preventDefault(); if (e.repeat) return;
  if (G.state === 'run') { const k = { ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', KeyZ: 'up', ArrowDown: 'down', KeyS: 'down' }[c]; if (k) act[k](); else if (c === 'Space') call(); }
  else if (G.state === 'title' && /Space|ArrowUp/.test(c) && !btn && ready && $('panel').hidden) start();
  if (c === 'Escape' || c === 'KeyP') { if (G.state === 'run') pause(); else if (G.state === 'pause') resume(); }
});
cv.addEventListener('pointerdown', e => { Snd.init(); cv.focus({ preventScroll: true }); sw = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false }; });
addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id || G.state !== 'run') return; const x = e.clientX - sw.x, y = e.clientY - sw.y, m = Math.max(Math.abs(x), Math.abs(y)); if (m < 26) return;
  // un geste = une action ; on peut enchaîner une autre direction sans lever le doigt
  const a = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'); sw.x = e.clientX; sw.y = e.clientY; if (a === sw.last) return; sw.last = a; act[a](); sw.used = true; tap = -1;
});
addEventListener('pointerup', e => { if (Snd.ac) Snd.init(); if (!sw || e.pointerId !== sw.id) return; if (!sw.used && G.state === 'run') { if (T - tap < .32) { tap = -1; call(); } else tap = T; } sw = null; });
addEventListener('pointercancel', () => { sw = null; });
$('title').addEventListener('click', e => { if (ready && !e.target.closest('button,claude-share')) start(); });
$('call').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); call(); }); $('call').addEventListener('click', e => { if (e.detail === 0) call(); });
addEventListener('blur', () => G.state === 'run' && pause());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'run') pause(); Snd.ac?.suspend(); } else Snd.ac?.resume(); });
document.addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });

function did(a) { const h = Road.hints?.[0]; if (h && h.near && (h.a === a)) { Road.hints.shift(); G.slow = 1; if (!Road.hints.length) { Road.hints = null; save.tuto = true; keep(); } } }
function move(k) { const l = G.lane + k; if (l < 0 || l > 2) { G.x += k * .25; return did('side'); } G.from = G.lane; G.lane = l; G.moveT = 0; Snd.fx('lane'); did('side'); }
function jump() { if (G.y <= G.gr + .05) { G.vy = G.boots > 0 ? 16.6 : 12.9; G.roll = 0; G.air = true; Snd.fx('jump'); did('up'); } else G.want = .16; }
function roll() { if (G.y > G.gr + .05) G.vy = -22; G.roll = .72; Snd.fx('roll'); did('down'); }
const open = () => G.ev && !G.ev.done; // un imprévu attend sa solution : l'appel est offert
function call() {
  const free = open(); if (G.state !== 'run' || G.halo > 0 && !free) return; if (!free && G.calls < 1) { say('Plus d’appel. Ramasse un téléphone.'); return Snd.fx('early'); }
  if (!free) G.calls--; G.used++; protect(free ? 5 : 10); did('call');
  if (free) { solve(); save.help = (save.help | 0) + 1; keep(); } banner('Allô Ouf. On est avec vous.', 'good', 1.8); hud();
}
// Un imprévu, une assurance, une solution
function solve() {
  const e = G.ev; e.done = 1; e.t = 0; const h = Road.obs.find(o => o.hero && o.ev === e); Road.obs = Road.obs.filter(o => o !== h);
  for (const o of Road.obs) if (o.ev === e && !o.fly) { o.fly = .001; o.fx = rnd(-5, 5); }
  if (h) { const near = o => o.b === undefined ? o.w - G.d > 26 && o.w < h.w + 32 : o.a < h.w + 32 && o.b > G.d + 8; Road.obs = Road.obs.filter(o => !near(o)); Road.boxes = Road.boxes.filter(o => !near(o)); }
  if (h) G.help = { t: 0, w: Math.max(h.w, G.d + 11), x: LX(h.lane), lane: h.lane, id: e.id, e };
}
function settle(e, called) {
  G.lastEv = e; G.ev = null; e.w1 = -1; G.evDone++; G.bonus += called ? 200 : 50; G.tiles += called ? 10 : 0; hud(); banner(e.win, 'good', 2.6, e.cover); Snd.fx('power'); if (G.halo <= 0) Snd.mode = 'play'; if (e.id === 'annule') Road.board = { w: G.d + 45 }; if (G.mine) G.mine.end = .01;
}
// La dépanneuse arrive, répare ou remorque, puis libère la route
function helping(dt) {
  const h = G.help; if (!h) return; if (h.w - G.d < 24 || h.t) h.t += dt; if (h.t < 1.5) h.w = Math.max(h.w, G.d + 11);
  if (h.t >= .8 && !h.fix) { h.fix = 1; Snd.fx('item'); burst(h.x, 1.2, h.w - G.d - .5, ['#5ff0e0', '#fff6e6', '#ffd27a'], 16, 5); }
  if (h.t > 1.25 && !h.set) { h.set = 1; settle(h.e, true); }
  if (h.t > 1.5) { h.v = Math.min(G.v + 16, (h.v ?? G.v) + dt * 26); h.tw = (h.tw ?? h.w + 2.4) + h.v * dt; if (h.id === 'panne') { h.w = h.tw - 2.4; h.tx += (h.x - h.tx) * Math.min(1, dt * 9); } else { const d = h.x < -.1 || h.x < .1 && G.x > .1 ? -1 : 1; h.d ??= d; h.x += (h.d * 3.95 - h.x) * Math.min(1, dt * 4); } }
  if (h.w < G.d - 7 || h.w > G.d + 110) G.help = null;
}
function protect(t) { G.halo = t; G.haloT = 0; G.haloMax = t; G.stress = 0; Snd.mode = 'bubble'; Snd.fx('call'); buzz(30); }

// ---------- Textes et éclats
function say(text, t = 1.3) { G.says = [{ text: nb(text), t }]; }
function pop(text) { G.pops.push({ text, t: .8, x: G.x, y: G.y + 2.6 }); }
function banner(text, cls = '', t = 1.9, sub) { const b = $('banner'); b.textContent = nb(text); if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); } b.className = cls; b.hidden = false; G.banT = t; }
function burst(x, y, z, cols, n = 10, sp = 4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(.3, 1) * sp; G.fx.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, vz: rnd(0, 3), t: rnd(.35, .8), c: cols[i % cols.length], s: rnd(.06, .15), a }); } }

// ---------- Déroulement
function show(id) { for (const k of ['title', 'panel']) $(k).hidden = k !== id; }
function start() {
  Snd.init(); Snd.mode = 'play'; Snd.next = 0; Snd.rate = 1; show(''); const tuto = !save.tuto; Road.reset(tuto); if (!tuto) Road.hints = null;
  Object.assign(G, { state: 'run', d: 0, v: 6, lane: 1, from: 1, x: 0, moveT: 1, y: 0, vy: 0, gr: 0, air: false, roll: 0, want: 0, ph: 0, calls: tuto ? 2 : 1, used: 0, halo: 0, haloT: 0, haloMax: 1, haloEnd: 0, boots: 0, magnet: 0, x2: 0, stress: 0, inv: 0, tiles: 0, bonus: 0, streak: 0, ev: null, help: null, evDone: 0, lastEv: null, slow: 1, spd: 1, shake: 0, fx: [], says: [], pops: [], turn: 0, slip: 0, time: 0, saved: false, asks: 0, seen: 0, mine: null, dayOk: false });
  $('hud').hidden = $('call').hidden = false; hud(); cv.focus({ preventScroll: true }); camX = camY = 0;
}
const score = () => Math.floor(G.d) + G.bonus + G.tiles * 5;
function hud() { $('coins').lastElementChild.textContent = G.tiles; const f = open(); $('call').querySelector('em').textContent = f ? 'Offert' : G.calls; $('call').classList.toggle('none', !f && !G.calls); $('call').classList.toggle('now', !!f); }
function pause() { G.state = 'pause'; sw = null; panel(`<h2>Pause</h2><div class="acts"><button class="go" id="ok">Reprendre</button><button id="again">Recommencer</button><button class="mute"></button></div>`, 'ok', resume); $('again').onclick = start; }
function resume() { show(''); G.state = 'run'; cv.focus({ preventScroll: true }); }
$('pause').onclick = () => G.state === 'run' && pause();
function trip(back) { // petit choc : le stress monte ; deux de suite et Inès s'arrête
  if (G.inv > 0) return; if (G.halo > 0) return smash(); if (back) { G.lane = G.from; G.moveT = 0; } G.inv = .55; G.shake = calm ? 0 : .2; buzz(40); Snd.fx('hit'); burst(G.x, G.y + 1, 0, ['#ffd27a', '#fff6e6'], 8); G.v *= .8; if (G.stress > 25) return crash(); G.stress = 88; say('Hm. Doucement.');
}
function smash() { G.halo = 0; G.haloEnd = .01; G.inv = 1.1; G.shake = calm ? 0 : .3; Snd.mode = G.ev ? 'event' : 'play'; Snd.fx('item'); buzz(60); burst(G.x, G.y + 1.2, .4, ['#5ff0e0', '#fff6e6', '#1fd1c1'], 26, 8); clearRoad(16); pop('Protégée !'); G.bonus += 50; }
function clearRoad(n) { for (const o of Road.obs) if (!o.hero && o.w - G.d < n && o.w > G.d - 2) { o.fly = .001; o.fx = rnd(-5, 5); } Road.boxes = Road.boxes.filter(b => b.a - G.d > n || b.b < G.d); }
function crash() {
  G.state = 'crash'; G.crT = 0; G.shake = calm ? 0 : .35; G.stress = 100; Snd.mode = 'off'; Snd.fx('hit'); Snd.fx('crack'); buzz([60, 40, 60]); G.halo = 0; G.vy = 0; burst(G.x, G.y + 1.2, 0, ['#ffd27a', '#fff6e6', '#ee9440'], 16, 6); say('Pfff… Bon.', 1.6);
}
function ask() {
  const e = G.ev || G.lastEv; G.state = 'ask'; G.askT = 5; $('call').hidden = true;
  $('card').className = 'card ask'; panel(`<h2>${G.ev ? G.ev.what : 'Un imprévu ?'}</h2><p>Ça va aller. L’assistance peut remettre Inès en route.</p><button class="go" id="ok">Appeler l’assistance</button><div id="left"><i></i></div><button class="no" id="no">Non, terminer la course</button>`, 'ok', () => {
    const f = open(); if (f) solve(); else G.calls--; G.used++; G.asks++; hud(); $('call').hidden = false; show(''); G.state = 'run'; clearRoad(34); G.y = 0; G.gr = 0; G.roll = 0; G.v = Math.max(9, G.v * .8); G.inv = 1.2; G.x = LX(G.lane); protect(6); banner('Allô Ouf. On repart ensemble.', 'good', 1.9); cv.focus({ preventScroll: true });
  }); $('no').onclick = end;
}

// ---------- Mise à jour
function baseSpeed() { return Math.min(23, 10.5 + G.d / 170); }
function update(dt) {
  T += dt; G.dt = dt; if (G.state === 'title') { G.d += calm ? 0 : dt * 1.2; return; }
  if (G.state === 'pause' || G.state === 'end') return;
  if (G.banT > 0 && (G.banT -= dt) <= 0) $('banner').hidden = true; for (const s of G.says) s.t -= dt; G.says = G.says.filter(s => s.t > 0); for (const s of G.pops) s.t -= dt; G.pops = G.pops.filter(s => s.t > 0); G.shake = Math.max(0, G.shake - dt);
  for (const f of G.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vy -= 14 * dt; } G.fx = G.fx.filter(f => f.t > 0);
  if (G.state === 'ask') { G.askT -= dt; $('left') && ($('left').firstElementChild.style.width = Math.max(0, G.askT / 5 * 100) + '%'); if (G.askT <= 0) end(); return; }
  if (G.state === 'crash') { G.crT += dt; G.y = Math.max(G.gr, G.y - 9 * dt); if (G.crT > 1) (G.calls > 0 || open()) && G.asks < 3 ? ask() : end(); return; }
  // tutoriel : le temps ralentit jusqu'au bon geste
  const h = Road.hints?.[0]; if (h) { if (G.d > h.w - 13 && !h.near) { h.near = true; if (h.a === 'side' && G.lane !== 1) did('side'); } if (h.near) { G.slow = .16; if (G.d > h.w + 1) { Road.hints.shift(); G.slow = 1; } } if (Road.hints && !Road.hints.length) { Road.hints = null; save.tuto = true; keep(); } } else G.slow = G.help?.t > 0 && G.help.t < 1.5 ? .72 : 1;
  G.spd += (G.slow - G.spd) * Math.min(1, dt * 14); dt *= G.spd;
  G.time += dt; G.v += (baseSpeed() - G.v) * Math.min(1, dt * 1.6); G.d += G.v * dt; G.ph += dt * (7.5 + G.v * .32); G.inv -= dt; G.stress = Math.max(0, G.stress - dt * 9); Snd.rate = 1.04 - Math.min(.2, G.d / 9000);
  for (const k of ['boots', 'magnet', 'x2']) G[k] = Math.max(0, G[k] - dt); if (G.halo > 0) { G.haloT += dt; if ((G.halo -= dt) <= 0) { G.halo = 0; G.haloEnd = .01; Snd.mode = G.ev ? 'event' : 'play'; } } if (G.haloEnd && (G.haloEnd += dt) > .6) G.haloEnd = 0;
  Road.grow(G.d + FAR + 20, G.v); Road.prune(G.d);
  // imprévus
  helping(dt); if (G.ev?.done && !G.help && (G.ev.t += dt) > 1) settle(G.ev, true);
  const e = G.ev?.done ? G.ev : Road.evs.find(e => G.d > e.w0 - 14 && G.d < e.w1); G.alert = !!e && G.d < e.w0 + 2;
  if (e && G.ev !== e) { G.ev = e; save.ev = (EVENTS.findIndex(q => q.id === e.id) + 1) % EVENTS.length; hud(); if ((save.help | 0) < 3) say(touch ? 'Double appui : l’assistance' : 'Espace : l’assistance', 2.6); Snd.fx('ears'); setTimeout(() => G.ev === e && Snd.fx('alarm'), 350); banner(e.title); if (G.halo <= 0) Snd.mode = 'event'; if (e.id === 'valise') G.mine = { z: 6, lane: G.lane, x: G.x }; }
  if (!e && G.ev) settle(G.ev, false);
  if (Road.board && Road.board.w < G.d - 7) Road.board = null;
  if (G.mine) { const m = G.mine, r = Road.rows.find(r => r.w > G.d + 9); m.x += (LX(r ? r.lane : 1) - m.x) * Math.min(1, dt * 7); m.z += ((m.end ? -8 : 11) - m.z) * Math.min(1, dt * (m.end ? 3 : 1.5)); if (m.z < -4) G.mine = null; }
  // voies et saut
  G.moveT += dt; const slip = G.ev?.id === 'sol' && !G.ev.done && G.d > G.ev.w0, tx = LX(G.lane), k = 1 - Math.exp(-dt * (slip ? 9 : 19)), ox = G.x; G.x += (tx - G.x) * k; G.turn += (clamp((G.x - ox) / Math.max(dt, .001) * .022, -.3, .3) - G.turn) * Math.min(1, dt * 16);
  let gr = 0; for (const b of Road.boxes) { const a = b.a - G.d, z = b.b - G.d; if (a < .45 && z > -.4 && Math.abs(LX(b.lane) - G.x) < 1.35) {
      const top = b.ramp ? BH * clamp((.45 - a) / 4.2, 0, 1) : BH; if (G.y >= top - (b.ramp && a > -5 ? .8 : .55)) gr = Math.max(gr, top); else if (G.halo > 0) { smash(); return; } else if (G.inv <= 0 || a > -1.2 && b.lane === G.lane) { if (b.lane === G.lane && G.from !== G.lane && G.moveT < .3 && a < -.6) trip(true); else if (Math.abs(LX(b.lane) - G.x) < .95 && b.lane === G.lane) { if (G.inv > 0 && G.stress < 80) continue; return crash(); } } } }
  G.gr = gr; G.want = Math.max(0, G.want - dt); G.roll = Math.max(0, G.roll - dt); G.vy -= 41.6 * dt; G.y += G.vy * dt; if (G.y <= gr) { if (G.air && G.vy < -6) burst(G.x, gr, 0, ['#e9ecfb'], 3, 2); G.y = gr; G.vy = 0; G.air = false; if (G.want > 0) { G.want = 0; jump(); } } else if (G.y > gr + .3) G.air = true;
  // obstacles : les valises roulent vers Inès et croisent sa route au bon endroit
  for (const o of Road.obs) {
    if (o.fly) { o.fly += dt; continue; } const base = o.w - G.d, z = o.z = o.move ? base * 1.45 : base; if (z > .75 || z < -.6 || o.hit) continue; if (Math.abs(LX(o.lane) - G.x) > 1.2) continue;
    if (o.h && G.y > o.h - .28 || o.slide && G.roll > 0 && G.y < .9 || G.y > 2.9) { if (!o.ok) { o.ok = 1; G.bonus += 10; } continue; } if (o.h && G.vy > 6) continue; if (G.inv > 0) continue;
    if (G.halo > 0) { smash(); break; } o.hit = 1; if (o.h) { o.fly = .001; o.fx = rnd(-3, 3); trip(); } else if (G.from !== G.lane && G.moveT < .16 && z < 0) trip(true); else { return crash(); } if (G.state !== 'run') return;
  }
  Road.obs = Road.obs.filter(o => !(o.fly > 1.2));
  // carreaux et bonus
  for (const c of Road.coins) { const z = c.w - G.d; if (c.got) continue; const mg = G.magnet > 0 && z < 9 && z > -1; if (mg) { c.mx = (c.mx ?? LX(c.lane)) + (G.x - (c.mx ?? LX(c.lane))) * Math.min(1, dt * 11); c.y += (G.y + .4 - c.y) * Math.min(1, dt * 11); } if (Math.abs(z) < .7 && Math.abs((c.mx ?? LX(c.lane)) - G.x) < 1 && Math.abs(c.y + .6 - G.y - (G.roll > 0 ? .4 : .9)) < 1.25) { c.got = 1; Snd.run = T - G.lastC < .45 ? (Snd.run || 0) + 1 : 0; G.lastC = T; G.tiles += G.x2 > 0 ? 2 : 1; Snd.fx('coin'); G.fx.push({ x: G.x, y: c.y + .8, z: .2, vx: 0, vy: 3, vz: 0, t: .25, c: '#5ff0e0', s: .2, a: 0 }); hud(); } }
  Road.coins = Road.coins.filter(c => !c.got);
  for (const q of Road.items) if (!q.got && Math.abs(q.w - G.d) < .8 && Math.abs(LX(q.lane) - G.x) < 1.1 && G.y < 2.2) { q.got = 1; Snd.fx('power'); buzz(20); if (q.k === 'tel') { G.calls = Math.min(3, G.calls + 1); pop('+1 appel'); } if (q.k === 'i1') { G.boots = 10; pop('Grands sauts'); } if (q.k === 'i2') { G.magnet = 10; pop('Aimant'); } if (q.k === 'i3') { G.x2 = 12; pop('Carreaux x2'); } hud(); }
  Road.items = Road.items.filter(q => !q.got);
  if (!G.dayOk && save.day !== today() && daily().test()) { G.dayOk = true; save.day = today(); save.tiles += 100; keep(); banner('Défi du jour réussi : +100', 'good', 2.4); Snd.fx('win'); }
  if (Math.floor(G.d / 500) > G.seen) { G.seen++; pop(G.seen * 500 + ' m'); }
}

// ---------- Dessin
const mixC = (a, b, k) => { const p = (s, i) => parseInt(s.substr(i, 2), 16); return 'rgb(' + [1, 3, 5].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join() + ')'; };
const FOG = C('#33479c'), cache = {}, fog = (c, z) => { const k = clamp(Math.round((z - 14) / 6), 0, 11), id = c + k; return cache[id] ??= mixC(c, FOG, k / 13); };
const STARS = Array.from({ length: 50 }, (_, i) => [(i * 137.5) % 1000 / 1000, (i * 71.3) % 100 / 100, 1 + i % 3]);
function sky(g) {
  const hz = P(0, 0, FAR)[1], sh = -bend * 9000 - camX * 3; g.fillStyle = C('#1a2562'); g.fillRect(0, 0, VW, VH); [[C('#22327c'), .55], [C('#2f4596'), .3], [C('#4a55a8'), .13]].forEach(([c, k]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, hz - hz * k); g.quadraticCurveTo(VW / 2, hz - hz * k - 40, VW, hz - hz * k); g.lineTo(VW, VH); g.lineTo(0, VH); g.fill(); });
  g.fillStyle = C('#cfd8ff'); for (const [x, y, r] of STARS) { g.beginPath(); g.arc(x * VW, y * hz * .8, r * .7, 0, 7); g.fill(); }
  const mx = VW * .5 + sh * .5, my = G.state === 'title' ? -200 : hz * .52, R = Math.min(64, hz * .26); g.fillStyle = C('#ffe3b0'); g.beginPath(); g.arc(mx, my, R, 0, 7); g.fill(); g.fillStyle = C('#f6c98a'); g.beginPath(); g.arc(mx, my, R, -1.57, 1.57); g.quadraticCurveTo(mx + R * .7, my, mx, my - R); g.fill();
  g.fillStyle = C('#1b2c70'); g.fillRect(0, hz - 26, VW, 90); g.fillStyle = C('#f6c98a'); g.globalAlpha = .6; for (let i = 0; i < 5; i++) { const w = 20 + (i * 37) % 50; g.fillRect(mx - w / 2, hz - 23 + i * 5, w, 2); } g.globalAlpha = 1;
  const w = 480, h = 210; for (let x = ((sh * 1.2) % w + w) % w - w; x < VW; x += w) { const cx = Math.abs(x + w / 2 - VW / 2); g.drawImage(CA.far, x, hz - h * .62, w + 1, h); }
}
const quad = (g, a, b, c, d, f) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = f; g.fill(); };
const seg = (g, a, b, w, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
const HC = [[C('#c9d0ee'), C('#8f9bd0')], [C('#aab4e4'), C('#7581c2')], [C('#d9cfe6'), C('#a294c4')], [C('#b7c6ea'), C('#7f92cc')]], NR = -4.6, ST = 2;
function floor(g, k, a, b) {
  const wet = G.ev?.id === 'sol' && !G.ev.done && k * ST > G.ev.w0 - 4 && k * ST < G.ev.w1, X = LW * 1.5 + .75, z = (a + b) / 2, c = fog(k & 1 ? C('#7f8ccb') : C('#8996d3'), z); quad(g, P(-X, 0, a), P(X, 0, a), P(X, 0, b), P(-X, 0, b), c);
  if (wet) { const o = ((k * 7) % 5 - 2) * .9; quad(g, P(o - 1.7, 0, a), P(o + 1.6, 0, a + .1), P(o + 1.2, 0, b), P(o - 1.2, 0, b), fog(C('#a9e4f2'), z)); }
  // bandes de zellige entre les voies et sur les bords
  for (const [x, w] of [[-LW * 1.5 - .4, .34], [-LW / 2, .15], [LW / 2, .15], [LW * 1.5 + .4, .34]]) { quad(g, P(x - w, 0, a), P(x + w, 0, a), P(x + w, 0, b), P(x - w, 0, b), fog(C('#22357c'), z)); if (z < 46) for (const q of w > .2 ? [.25, .75] : [.5]) { const m = a + (b - a) * q, r = w * .82, dz = w > .2 ? .42 : .55; quad(g, P(x - r, 0, m), P(x, 0, m - dz), P(x + r, 0, m), P(x, 0, m + dz), fog((k + (q > .5 ? 1 : 0)) & 1 ? C('#1fd1c1') : C('#fff0d6'), z)); if (w > .2 && z < 24) quad(g, P(x - r * .4, 0, m), P(x, 0, m - dz * .4), P(x + r * .4, 0, m), P(x, 0, m + dz * .4), fog(C('#17857f'), z)); } }
}
// Tranche de maison sur le côté. i : 0 gauche, 1 droite
function sideHouse(g, h, i, k, a, b) {
  const d = i ? 1 : -1, x = d * 4.35, z = (a + b) / 2, [c, cs] = HC[h.c], H = h.h, w0 = k * ST, side = i ? cs : c, lw = P(0, 0, Math.max(0, a))[2] * .05; quad(g, P(x, 0, a), P(x, 0, b), P(x, H, b), P(x, H, a), fog(side, z));
  quad(g, P(x, H - .75, a), P(x, H - .75, b), P(x, H - .25, b), P(x, H - .25, a), fog(k & 1 ? C('#1fd1c1') : C('#17a99d'), z)); quad(g, P(x - d * .12, H, a), P(x - d * .12, H, b), P(x - d * .12, H + .28, b), P(x - d * .12, H + .28, a), fog(C('#e9ecfb'), z)); if (z < 60) { seg(g, P(x - d * .12, H + .28, a), P(x - d * .12, H + .28, b), lw); seg(g, P(x - d * .12, H, a), P(x - d * .12, H, b), lw * .7); seg(g, P(x, 0, a), P(x, 0, b), lw); }
  if (z < 50) for (let y = .7, r = 0; y < H - 2; y += 1.9, r++) { const n = (h.s * 7 + k * 13 + r * 5) % 7, m = (a + b) / 2, A = m - .42, B = m + .42; if (n === 0) continue; const door = r === 0 && n === 1, y0 = door ? 0 : y, y1 = y + 1.05; g.beginPath(); [P(x, y0, A), P(x, y1 - .3, A), P(x, y1 - .08, m - .3), P(x, y1, m), P(x, y1 - .08, m + .3), P(x, y1 - .3, B), P(x, y0, B)].forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fog(door ? C('#17a99d') : n < 4 ? C('#ffd27a') : C('#22306b'), z * (n < 4 && !door ? .5 : 1)); g.fill(); if (z < 34) { g.strokeStyle = INK; g.lineWidth = lw * .8; g.stroke(); } }
  if (h.a > w0 - .1 && h.a < w0 + ST) { const X2 = x + d * 9, q = a; quad(g, P(x, 0, q), P(X2, 0, q), P(X2, H, q), P(x, H, q), fog(cs, z + 6)); quad(g, P(x - d * .12, H, q), P(X2, H, q), P(X2, H + .28, q), P(x - d * .12, H + .28, q), fog(C('#c5cdf0'), z + 6)); if (z < 60) { for (let y = .8; y < H - 1.6; y += 1.9) for (let n = 0; n < 4; n++) { const X = x + d * (1.2 + n * 1.9), u = P(X, y, q), s = u[2]; if ((h.s + n * 3 + (y * 5 | 0)) % 4 === 0 || q < -2) continue; g.beginPath(); g.moveTo(u[0] - .36 * s, u[1]); g.lineTo(u[0] - .36 * s, u[1] - .7 * s); g.arc(u[0], u[1] - .7 * s, .36 * s, Math.PI, 0); g.lineTo(u[0] + .36 * s, u[1]); g.closePath(); g.fillStyle = (h.s + n) % 3 ? fog(C('#22306b'), z) : fog(C('#ffd27a'), z * .5); g.fill(); if (z < 34) { g.strokeStyle = INK; g.lineWidth = lw * .8; g.stroke(); } } seg(g, P(x, 0, q), P(x, H, q), lw * 1.2); seg(g, P(x - d * .12, H + .28, q), P(X2, H + .28, q), lw); } }
}
// Petite maison sur la voie : on court dessus
function box(g, b, a, e) {
  const x = LX(b.lane), w = .98, z = (a + e) / 2, [c, cs] = [[C('#fff0d6'), C('#d8c3ae')], [C('#d9d6ee'), C('#a9a5d2')], [C('#ffe0b8'), C('#d9a97c')]][b.c], hh = q => b.ramp ? BH * clamp((q + G.d - b.a) / 4.2, 0, 1) : BH, h0 = hh(a), h1 = hh(e), lw = P(0, 0, Math.max(0, a))[2] * .055;
  for (const d of [-1, 1]) if ((x + d * w - camX) * d < 0) { const X = x + d * w; quad(g, P(X, 0, a), P(X, 0, e), P(X, h1, e), P(X, h0, a), fog(cs, z)); if (h1 > 1.4) quad(g, P(X, h0 - .55, a), P(X, h1 - .55, e), P(X, h1 - .22, e), P(X, h0 - .22, a), fog((Math.floor((a + G.d) / ST)) & 1 ? C('#1fd1c1') : C('#17857f'), z)); if (z < 60) { seg(g, P(X, 0, a), P(X, 0, e), lw); } }
  const L = P(x - w, h0, a), R = P(x + w, h0, a), R1 = P(x + w, h1, e), L1 = P(x - w, h1, e); quad(g, L, R, R1, L1, fog(b.ramp && a + G.d < b.a + 4 ? C('#ee9440') : c, z)); if (b.ramp && a + G.d < b.a + 4 && z < 50) for (const q of [.25, .75]) { const m = a + (e - a) * q, y = hh(m); seg(g, P(x - w, y, m), P(x + w, y, m), lw * .9); } if (z < 60) { seg(g, L, L1, lw); seg(g, R, R1, lw); }
  if (Math.abs(a + G.d - b.a) < .01 || a <= NR + .01) if (!b.ramp && a > NR + .1) { const A = P(x - w, 0, a), B = P(x + w, 0, a), H = BH; quad(g, A, B, P(x + w, H, a), P(x - w, H, a), fog(c, z)); quad(g, P(x - w, H - .55, a), P(x + w, H - .55, a), P(x + w, H - .2, a), P(x - w, H - .2, a), fog(C('#1fd1c1'), z)); const p = P(x, 0, a), s = p[2]; if (z < 55) { g.fillStyle = fog(C('#22306b'), z); g.strokeStyle = INK; g.lineWidth = lw; for (const o of [-.48, .48]) { g.beginPath(); g.moveTo(p[0] + (o - .27) * s, p[1] - .5 * s); g.lineTo(p[0] + (o - .27) * s, p[1] - 1.1 * s); g.arc(p[0] + o * s, p[1] - 1.1 * s, .27 * s, Math.PI, 0); g.lineTo(p[0] + (o + .27) * s, p[1] - .5 * s); g.closePath(); g.fill(); g.stroke(); } g.strokeRect(A[0], p[1] - H * s, B[0] - A[0], H * s); } }
}
function sprite(g, n, x, y, z, u = 1, a = 0, sx = 1) { if (z < NR) return; const p = P(x, y, z), s = p[2] / 50 * u; g.save(); g.globalAlpha = clamp((FAR - z) / 14, 0, 1) * (Math.abs(x) < 3.6 && n !== 'porte' && n !== 'board1' ? clamp((z + 1.9) / 1.3, 0, 1) : 1); g.translate(p[0], p[1]); if (a) g.rotate(a); g.scale(s * sx, s); put(g, n); g.restore(); }
// Le panneau au-dessus de la voiture : ce qui ne va pas, puis réglé en turquoise
function sign(g, id, x, z, ok) {
  if (z < .5 || z > FAR - 6) return; const p = P(x, 3.05 + (calm ? 0 : Math.sin(T * 5) * .08), z), r = p[2] * .72, lw = r * .12;
  if (id === 'panne' && !ok) for (let i = 0; i < 4; i++) { const q = calm ? i / 4 : (T * .7 + i / 4) % 1, a = P(x + Math.sin(i * 2 + q * 3) * .4 - q * .5, 1.5 + q * 1.9, z); g.globalAlpha = (1 - q) * .9; g.fillStyle = '#e9ecfb'; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.arc(a[0], a[1], a[2] * (.2 + q * .4), 0, 7); g.stroke(); g.fill(); g.globalAlpha = 1; }
  g.fillStyle = ok ? '#5ff0e0' : '#fff6e6'; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0] - r * .3, p[1] + r * .9); g.lineTo(p[0], p[1] + r * 1.45); g.lineTo(p[0] + r * .3, p[1] + r * .9); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.stroke();
  if (ok) { g.lineCap = 'round'; for (const [w, c] of [[.42, INK], [.22, '#fff6e6']]) { g.strokeStyle = c; g.lineWidth = r * w; g.beginPath(); g.moveTo(p[0] - r * .4, p[1]); g.lineTo(p[0] - r * .08, p[1] + r * .34); g.lineTo(p[0] + r * .45, p[1] - r * .34); g.stroke(); } g.lineCap = 'butt'; } else { const s = r / 34; g.save(); g.translate(p[0], p[1]); g.scale(s, s); put(g, 's_' + id); g.restore(); }
}
function world(g) {
  sky(g); const k0 = Math.floor((G.d + NR) / ST), k1 = Math.floor((G.d + FAR) / ST), R = Road, by = {}, put1 = (w, f) => (by[Math.floor(w / ST)] ??= []).push(f);
  if (G.state !== 'title') {
    for (const c of R.coins) put1(c.w, () => sprite(g, 'piece', c.mx ?? LX(c.lane), c.y + .65, c.w - G.d, 1.25, 0, calm ? 1 : Math.cos(T * 4 + c.w * .5) * .75 + (Math.cos(T * 4 + c.w * .5) < 0 ? -.2 : .2)));
    for (const q of R.items) if (q.w - G.d > NR) put1(q.w, () => { const y = 1.05 + Math.sin(T * 4) * .12, p = P(LX(q.lane), y, q.w - G.d), r = p[2] * .62; if (q.k !== 'tel') { g.fillStyle = '#fff6e6'; g.strokeStyle = INK; g.lineWidth = r * .12; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.stroke(); } sprite(g, q.k, LX(q.lane), y, q.w - G.d, q.k === 'tel' ? 1.2 : .62); });
    for (const o of R.obs) { const z = o.move ? (o.w - G.d) * 1.45 : o.w - G.d; if (z > FAR || z < NR) continue; put1(z + G.d, () => { const f = o.fly || 0; sprite(g, o.k, LX(o.lane) + f * (o.fx || 0), f ? f * 9 - f * f * 6 : o.move ? Math.abs(Math.sin(T * 9 + o.w)) * .1 : 0, z + f * 12, o.move ? .98 : 1, f * 5 + (o.move ? Math.sin(T * 9 + o.w) * .05 : 0)); if (o.hero) sign(g, o.ev.id, LX(o.lane), z, 0); }); }
    const H = G.help; if (H) { const z = H.w - G.d, tz = (H.tw ?? H.w + 2.4) - G.d + (1 - clamp(H.t / .7, 0, 1)) ** 2 * 45; if (tz < FAR) put1(tz + G.d, () => { sprite(g, 'depan', H.tx ??= H.x + (H.x > .1 ? -1.9 : 1.9), 0, tz, 1.15); const p = P(H.tx, 2.95, tz); if (!calm && (T * 6 | 0) % 2 && tz > 0) { g.fillStyle = '#ffd27a'; g.globalAlpha = .5; g.beginPath(); g.arc(p[0], p[1], p[2] * .55, 0, 7); g.fill(); g.globalAlpha = 1; } }); if (z > NR && z < FAR) put1(z + G.d, () => { sprite(g, H.fix && H.id !== 'panne' ? 'a_ok' : 'a_' + H.id, H.x, 0, z, 1.08); if (z > 1) sign(g, H.id, H.x, z, H.fix); }); }
    if (G.mine) put1(G.mine.z + G.d, () => sprite(g, 'mine', G.mine.x, Math.abs(Math.sin(T * 7)) * .35, G.mine.z, .9, Math.sin(T * 7) * .12));
    if (R.board) put1(R.board.w, () => sprite(g, 'board1', 0, 0, R.board.w - G.d, 1.55));
  }
  for (const q of R.gates) put1(q.w, () => sprite(g, 'porte', 0, 0, q.w - G.d));
  g.lineCap = 'butt'; for (let k = k1; k >= k0; k--) { const a = Math.max(NR, k * ST - G.d), b = (k + 1) * ST - G.d; if (b > NR) floor(g, k, a, b + .02); }
  for (let k = k1; k >= k0; k--) {
    const w = k * ST, a = Math.max(NR, w - G.d), b = w + ST - G.d; if (b <= NR) continue;
    for (const i of [0, 1]) { const h = R.side[i].find(h => w >= h.a - .1 && w < h.b - .1); if (!h) continue; if (h.tree) { if (w < h.a + 1) sprite(g, h.tree, (i ? 1 : -1) * 5.6, 0, a + 1, h.tree === 'palm' ? 1.5 : 1.4); } else { sideHouse(g, h, i, k, a, b); if (h.lamp && w < h.a + 1) sprite(g, 'lamp', (i ? 1 : -1) * 4.05, 0, a, .9); } }
    const bx = []; for (const q of R.boxes) if (q.b > w && q.a < w + ST) bx.push(q); bx.sort((p, q) => Math.abs(LX(q.lane) - camX) - Math.abs(LX(p.lane) - camX)); for (const q of bx) { const s = Math.max(a, q.a - G.d), e = Math.min(b, q.b - G.d); if (e > s) box(g, q, s, e); }
    by[k]?.forEach(f => f()); if (G.state !== 'title' && k === Math.floor(G.d / ST)) player(g);
  }
}
function player(g) {
  const p = P(G.x, G.y, 0), q = P(G.x, G.gr, 0), s = S0 * 2.3 / 1195, stop = G.state === 'crash' || G.state === 'ask' || G.state === 'end', m = stop ? 'stop' : G.y > G.gr + .12 ? 'air' : G.roll > 0 ? 'slide' : 'run', sc = p[2] / S0;
  g.fillStyle = INK; g.globalAlpha = .4; g.beginPath(); g.ellipse(q[0], q[1] + 2, S0 * .55 * (1 - Math.min(.5, (G.y - G.gr) * .18)), S0 * .12, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  const hy = p[1] - S0 * 1.12, hr = S0 * 1.42 / 113, on = G.halo > 0 || G.haloEnd; if (on) ring(g, p[0], hy, hr, 0);
  // le casque s'allume juste avant un imprévu
  const lit = G.alert && (calm || (T * 7 | 0) % 2 === 0);
  if (!(G.inv > 0 && G.halo <= 0 && !G.haloEnd && !stop && (T * 16 | 0) % 2)) drawBack(g, { x: p[0], y: p[1] + 3, s: s * sc, ph: G.ph, m, lean: G.turn, lit, t: T });
  if (on) ring(g, p[0], hy, hr, 1);
  if (G.alert) { g.strokeStyle = '#5ff0e0'; g.lineWidth = 4; g.lineCap = 'round'; for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const r = 16 + i * 11 + (T * 30) % 11; g.beginPath(); g.arc(p[0] + d * S0 * .24, p[1] - S0 * 2.04, r, d > 0 ? -.6 : Math.PI - .6, d > 0 ? .6 : Math.PI + .6); g.stroke(); } g.lineCap = 'butt'; }
}
function ring(g, x, y, k, part) {
  const N = 18, t = Math.min(1, G.haloT / .5), out = G.haloEnd ? G.haloEnd / .6 : 0, low = G.halo > 0 && G.halo < 2 && (T * 8 | 0) % 2; g.save(); g.translate(x, y); g.scale(k, k);
  if (!part) { if (!out) { g.globalAlpha = .22; g.fillStyle = '#1fd1c1'; g.beginPath(); g.arc(0, 0, 101, 0, 7); g.fill(); } }
  else for (let i = 0; i < N; i++) { const q = clamp((t * (N + 5) - i) / 5, 0, 1), e = 1 - (1 - q) ** 3; if (!q) continue; g.save(); g.globalAlpha = (1 - out) * (low ? .35 : 1); g.rotate(-1.57 + i / N * 6.2832 + (calm ? 0 : T * .7)); g.translate((1 - e) * 80 + out * 170, 0); put(g, 'tile' + i % 2); g.restore(); }
  g.restore();
}
const font = (n, it) => `${it ? 'italic 800' : '700'} ${n}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;
function render() {
  if (!ready) return; const g = ctx; g.setTransform(S, 0, 0, S, 0, 0); g.lineJoin = 'round'; if (G.state === 'title') return renderTitle(g);
  bend = calm ? 0 : Math.sin(G.d / 95) * .0034 * Math.min(1, G.d / 80); camX += (G.x * .72 - camX) * Math.min(1, (G.dt || .016) * 12); camY += (G.gr * .75 + (G.y - G.gr) * .12 - camY) * Math.min(1, (G.dt || .016) * 7); if (G.shake > 0) g.translate(rnd(-4, 4), rnd(-3, 3)); world(g);
  for (const f of G.fx) { const p = P(f.x, f.y, f.z), r = f.s * p[2]; g.save(); g.translate(p[0], p[1]); g.rotate(f.a + T * 3); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .7, 0); g.lineTo(0, r); g.lineTo(-r * .7, 0); g.closePath(); g.fillStyle = f.c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); g.restore(); }
  if (G.v > 15 && G.state === 'run' && !calm) { g.strokeStyle = '#fff6e6'; g.globalAlpha = Math.min(.5, (G.v - 15) / 14); g.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const a = i * 2.4 + (T * 6 | 0) * 1.7, r = VW * .42 + (i * 31) % 60, X = VW / 2 + Math.cos(a) * r, Y = VH * .45 + Math.sin(a) * VH * .4; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * 46, Y + Math.sin(a) * 60); g.stroke(); } g.globalAlpha = 1; }
  g.textAlign = 'center'; for (const s of G.pops) { const p = P(s.x, s.y + (.8 - s.t) * 1.2, 0); g.font = font(30, 1); g.lineWidth = 7; g.strokeStyle = INK; const w = g.measureText(s.text).width / 2 + 8, X = clamp(p[0], w, VW - w); g.strokeText(s.text, X, p[1]); g.fillStyle = '#5ff0e0'; g.fillText(s.text, X, p[1]); }
  for (const s of G.says) { const p = P(G.x, G.y + 2.75, 0); label(g, s.text, p[0], p[1] - 30, 23, true); }
  const h = Road.hints?.[0]; if (h?.near && G.state === 'run') hint(g, h);
  pulse(); const sc = String(score()); if ($('score').textContent !== sc) $('score').textContent = sc; power();
}
function label(g, t, x, y, n, tail) { g.font = font(n); g.textAlign = 'center'; const w = g.measureText(t).width + 34, X = clamp(x, w / 2 + 10, VW - w / 2 - 10), h = n + 16; g.fillStyle = '#fff6e6'; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(X - w / 2, y); g.lineTo(X + w / 2, y); g.lineTo(X + w / 2 - 6, y + h); if (tail) { g.lineTo(x + 14, y + h); g.lineTo(x + 2, y + h + 18); g.lineTo(x - 4, y + h); } g.lineTo(X - w / 2 + 6, y + h); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.fillText(t, X, y + h * .7); }
const KEYS = { side: 'Flèche gauche ou droite', up: 'Flèche du haut', down: 'Flèche du bas', call: 'Espace : appelle l’assistance' }, touch = matchMedia('(pointer:coarse)').matches;
function hint(g, h) { const y = VH * .3, q = calm ? 0 : (T * 1.3 % 1); label(g, touch ? h.t : KEYS[h.a], VW / 2, y, 27); g.save(); g.translate(VW / 2, y + 92); g.fillStyle = '#1fd1c1'; g.strokeStyle = INK; g.lineWidth = 5; if (h.a === 'call') { for (const r of [18, 18 + q * 26]) { g.globalAlpha = r > 18 ? 1 - q : 1; g.beginPath(); g.arc(0, 0, r, 0, 7); r > 18 ? g.stroke() : (g.fill(), g.stroke()); } } else for (const a of { side: [Math.PI, 0], up: [-Math.PI / 2], down: [Math.PI / 2] }[h.a]) { g.save(); g.rotate(a); g.translate(h.a === 'side' ? 24 + q * 22 : -10 + q * 22, 0); g.beginPath(); g.moveTo(-14, -9); g.lineTo(6, -9); g.lineTo(6, -22); g.lineTo(30, 0); g.lineTo(6, 22); g.lineTo(6, 9); g.lineTo(-14, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); }
function power() { const L = [['i1', G.boots / 10], ['i2', G.magnet / 10], ['i3', G.x2 / 12], ['tel', G.halo / G.haloMax]].filter(a => a[1] > 0), id = L.map(a => a[0]).join(), el = $('power'); if (el.dataset.k !== id) { el.dataset.k = id; el.replaceChildren(...L.map(a => { const d = document.createElement('div'), i = document.createElement('i'); d.append(icon(document.createElement('canvas'), a[0]), i); return d; })); } L.forEach((a, i) => { el.children[i].lastElementChild.style.width = a[1] * 100 + '%'; }); }
// La ligne de stress : un pouls. Au-delà du trait, un deuxième choc arrête la course
function pulse() {
  const c = $('pulse'), g = c.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth || 300; if (Math.abs(c.width - w * d) > 2) { c.width = w * d; c.height = 44 * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, 44); const q = G.stress / 100, am = 4 + q * 13; g.strokeStyle = G.halo > 0 ? '#5ff0e0' : q > .25 ? '#ff9a52' : '#fff6e6'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 22);
  for (let x = 0; x <= w; x += 2) { const u = ((x + (calm ? 0 : T * (50 + q * 80))) % 62) / 62, b = u < .1 ? -u / .1 * .5 : u < .2 ? -.5 + (u - .1) / .1 * 1.5 : u < .3 ? 1 - (u - .2) / .1 * 1.7 : u < .37 ? -.7 + (u - .3) / .07 * .7 : 0; g.lineTo(x, 22 - b * am); } g.stroke();
}
function renderTitle(g) {
  if (!Road.side) { Road.reset(); } Road.grow(G.d + FAR + 20, 10); Road.prune(G.d); Road.boxes = []; bend = 0; camX = 0; camY = 0; const tall = innerHeight > innerWidth, dx = tall ? 0 : VW * .23, up = tall ? VH * .07 : 0; g.fillStyle = C('#1a2562'); g.fillRect(0, 0, VW, VH); g.save(); g.translate(0, -up); world(g); g.restore(); if (up) { g.fillStyle = C('#8996d3'); }
  const x = VW / 2 - dx, y = VH * (tall ? .655 : .92), s = (tall ? VH * .37 : VH * .68) / 1250, cy = y - 760 * s, k = 760 * s / 113 * .9; g.save(); g.translate(x, cy); g.scale(k, k); g.fillStyle = C('#ffe3b0'); g.beginPath(); g.arc(0, 0, 101, 0, 7); g.fill(); g.fillStyle = C('#f6c98a'); g.beginPath(); g.arc(0, 0, 101, -1.57, 1.57); g.quadraticCurveTo(62, 0, 0, -101); g.fill(); for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * 6.2832 + (calm ? 0 : T * .06)); put(g, 'tile' + i % 2); g.restore(); } g.restore();
  g.fillStyle = INK; g.globalAlpha = .5; g.beginPath(); g.ellipse(x, y + 3, 330 * s, 26 * s, 0, 0, 7); g.fill(); g.globalAlpha = 1; const p = idlePose(T); drawInes(g, { pose: p, x, y, s, calm: T % 3.8 < .13 });
}

// ---------- Défi du jour
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function daily() { const d = new Date(), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return [{ t: 'ramasse 80 carreaux en une course', test: () => G.tiles >= 80 }, { t: 'cours 900 mètres', test: () => G.d >= 900 }, { t: 'règle 2 imprévus en une course', test: () => G.evDone >= 2 }, { t: 'cours 500 mètres sans appeler', test: () => G.d >= 500 && !G.used }][n % 4]; }

// ---------- Fin, tenues et classement
function end() {
  G.state = 'end'; Snd.mode = 'title'; $('hud').hidden = $('call').hidden = $('banner').hidden = true; const sc = score(), rec = sc > save.best && save.best > 0; if (!G.saved) { G.saved = true; G.final = sc; save.tiles += G.tiles; save.best = Math.max(save.best, sc); save.tuto ||= G.d > 115; keep(); if (rec) Snd.fx('win'); }
  const name = store.get('cva-name', ''), e = G.lastEv || G.ev || EVENTS[save.tiles % EVENTS.length];
  panel(`${rec ? '<span class="new">Nouveau record !</span>' : `<h2>${G.d > 600 ? 'Belle course !' : 'On repart ?'}</h2>`}<div class="pts">${sc}</div><div class="sum"><span>Distance</span><b>${Math.floor(G.d)} m</b><span>Carreaux ramassés</span><b>+${G.tiles}</b><span>Imprévus réglés</span><b>${G.evDone}</b><span>Meilleur score</span><b>${save.best}</b></div>
  <div class="acts"><button class="go" id="ok">Rejouer</button><button id="shop">Tenues</button><button id="b">Classement</button></div>
  <form id="f"><input id="name" maxlength="14" autocomplete="off" placeholder="Ton prénom" aria-label="Ton prénom ou surnom"><button>Envoyer</button></form>
  <p class="note"><b>${e.what} : ${e.cover.toLowerCase()}</b><br>${e.tip}</p>`, 'ok', start);
  $('name').value = name; $('shop').onclick = () => shop(end); $('b').onclick = () => board(); $('f').onsubmit = ev => { ev.preventDefault(); const n = $('name').value.trim().slice(0, 14); if (!n) return $('name').focus(); store.set('cva-name', n); saveScore(n); }; title();
}
function shop(back) {
  panel(`<h2>Tenues d’Inès</h2><p>Tu as ${save.tiles} carreaux.</p><div class="shop">${SKINS.map((s, i) => `<button data-n="${i}" class="${save.skin === i ? 'on' : ''}"><canvas class="p"></canvas>${s.name}<small>${save.skin === i ? 'Portée' : save.own.includes(i) ? 'Choisir' : `<canvas class="ic" data-i="piece"></canvas>${s.cost}`}</small></button>`).join('')}</div><div class="acts"><button class="go" id="ok">Retour</button></div>`, 'ok', back);
  $('card').querySelectorAll('.ic').forEach(icon); $('card').querySelectorAll('[data-n]').forEach(b => { const i = +b.dataset.n; portrait(b.firstElementChild, i); b.onclick = async () => { if (!save.own.includes(i)) { if (save.tiles < SKINS[i].cost) { $('card').querySelector('p').textContent = `Il te manque ${SKINS[i].cost - save.tiles} carreaux pour ${SKINS[i].name}.`; return Snd.fx('early'); } save.tiles -= SKINS[i].cost; save.own.push(i); Snd.fx('win'); } else Snd.fx('click'); await dress(i); title(); shop(back); }; });
}
async function portrait(c, i) { const w = c.width = 260, h = c.height = 300, g = c.getContext('2d'), old = { ...CA }, cur = save.skin, im = {}; await Promise.all(JACKET.map(n => new Promise(r => { const s = SPR[n], q = new Image(s[2], s[3]); q.onload = () => { im[n] = q; r(); }; q.src = 'data:image/svg+xml,' + encodeURIComponent(tint(n, i)); }))); Object.assign(CA, im); wear(i); drawInes(g, { pose: { ...idlePose(0), aB: -.5 }, x: w / 2, y: h + 175, s: .34 }); for (const n of JACKET) CA[n] = old[n]; wear(cur); }
let db = null; const dbReady = window.claude?.use ? window.claude.use('db').then(d => db = d).catch(() => null) : Promise.resolve(null);
const timeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('délai')), ms))]), rowOk = r => r && typeof r.name === 'string' && Number.isFinite(r.score), COL = 'scores3';
async function saveScore(name) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7), row = { name, score: G.final, dist: Math.floor(G.d), at: Date.now() }; store.set('cva3-scores', [...store.get('cva3-scores', []), { id, ...row }].sort((a, b) => b.score - a.score).slice(0, 50)); $('card').innerHTML = '<h2>Un instant…</h2>';
  if (db) try { await timeout(db.doc(COL + '/' + id).set(row), 6000); } catch { } board(id);
}
async function board(me) {
  const from = G.state; $('card').innerHTML = '<h2>Classement</h2><p>Chargement…</p>'; show('panel'); let rows = store.get('cva3-scores', []), shared = false; if (!db) await timeout(dbReady, 1500).catch(() => { });
  if (db) try { const s = await timeout(db.collection(COL).orderBy('score', 'desc').limit(50).get(), 6000), m = new Map(rows.map(r => [r.id, r])); s.docs.forEach(d => m.set(d.id, { id: d.id, ...d.data() })); rows = [...m.values()]; shared = true; } catch { }
  if (G.state !== from) return; rows = rows.filter(rowOk).sort((a, b) => b.score - a.score); const at = rows.findIndex(r => r.id === me), ti = from === 'title';
  panel(`<h2>Classement</h2><ol></ol><small>${shared ? 'Scores de toutes les personnes invitées sur ce lien.' : 'Scores gardés sur cet appareil.'}</small><div class="acts"><button class="go" id="ok">${ti ? 'Retour' : 'Rejouer'}</button></div>`, 'ok', ti ? toTitle : start);
  const line = (r, i) => { const li = document.createElement('li'); if (r.id === me) li.className = 'me'; for (const [t, x] of [['span', i + 1], ['span', r.name.slice(0, 14)], ['b', r.score]]) { const e = document.createElement(t); e.textContent = x; li.append(e); } return li; }, ol = $('card').querySelector('ol'); if (!rows.length) ol.textContent = 'Personne pour l’instant. À toi de jouer !'; rows.slice(0, 8).forEach((r, i) => ol.append(line(r, i))); if (at >= 8) ol.append(line(rows[at], at));
}
function panel(html, focus, ok) { if (G.state !== 'ask') $('card').className = 'card'; $('card').innerHTML = nb(html); show('panel'); $('panel').scrollTop = 0; const b = $('ok'); if (b) b.onclick = () => { Snd.fx('click'); ok(); }; if (focus) $(focus).focus({ preventScroll: true }); muteLabel(); }
function toTitle() { if (G.state !== 'title') { G.state = 'title'; } title(); show('title'); }
function title() { $('purse').textContent = save.tiles; $('best').textContent = save.best ? 'Record : ' + save.best : 'Niveau 1 : Le départ'; $('daily').textContent = nb(save.day === today() ? 'Défi du jour réussi. Reviens demain.' : `Défi du jour : ${daily().t}. +100 carreaux`); }
function muteLabel() { document.querySelectorAll('.mute').forEach(b => { b.textContent = 'Son : ' + (Snd.on ? 'oui' : 'non'); b.onclick = () => { Snd.init(); Snd.set(!Snd.on); store.set('cva-son', Snd.on); muteLabel(); }; }); }
Snd.on = store.get('cva-son', true); muteLabel(); title(); $('play').onclick = start; $('btnBoard').onclick = () => board(); $('btnShop').onclick = () => ready && shop(toTitle);
$('btnInfo').onclick = () => panel(`<h2>À propos</h2><ul><li>Démo du niveau 1. Aucun sponsor n’a donné son accord à ce jour.</li><li>« Allô Ouf » est une assistance inventée pour le jeu.</li><li>Le jeu explique des idées générales. Il ne promet aucune garantie ni aucun remboursement. Seul un contrat dit ce qui est couvert.</li><li>Dessins, musique, textes et code sont originaux. Ils ont été faits avec l’IA (Claude), à partir d’une idée humaine.</li></ul><div class="acts"><button class="go" id="ok">Retour</button></div>`, 'ok', toTitle);
let last = 0; function frame(t) { requestAnimationFrame(frame); const raw = (t - last) / 1000 || 0, dt = Math.min(.05, raw); last = t;
  if (G.state === 'run' && raw < .3) { slowT += raw; if (++slowN === 60) { if (slowT / 60 > .024 && sharp > .4) { sharp *= .72; if (sharp < .6) FAR = 58; resize(); } slowT = slowN = 0; } } if (!window.manual) { const n = dt > .025 ? 2 : 1; for (let i = 0; i < n; i++) update(dt / n); render(); } } requestAnimationFrame(frame);
