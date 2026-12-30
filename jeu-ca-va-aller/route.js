// La route : ce qui arrive devant Inès. Distances en mètres, 3 voies (0, 1, 2).
const LW = 2.2, BH = 2.3;                          // largeur de voie, hauteur des petites maisons sur lesquelles on court
// h : on saute par-dessus si l'on est plus haut. slide : on passe dessous. sinon : on change de voie
const KIND = {
  haie: { h: .95 }, sacs: { h: 1.0 }, seaux: { h: .95 }, fil: { slide: 1 }, pile: { full: 1 }, panneau: { full: 1 },
  voit: { full: 1 }, voit2: { full: 1 }, cones: { h: .95 }, pneus: { h: .95 },
  case1: { h: 1.05, move: 1 }, case2: { h: 1.05, move: 1 }, case3: { h: 1.05, move: 1 }
};
const LOW = ['haie', 'sacs', 'haie'], FULL = ['pile'];
// Les imprévus. La règle : un imprévu, une assurance, une solution. Phrases générales, sans nom de compagnie et sans promesse.
const AUTO = 'Assistance auto', CT = 'Le contrat dit dans quels cas.';
const EVENTS = [
  { id: 'panne', road: 1, title: 'Voiture en panne !', win: 'Panne réglée', what: 'Voiture en panne', cover: AUTO, tip: 'Une assurance auto avec assistance peut envoyer une dépanneuse. ' + CT },
  { id: 'valise', title: 'Valise perdue !', win: 'Valise retrouvée', what: 'Valise perdue', cover: 'Assurance voyage', tip: 'Pour un voyage à l’étranger, une assurance voyage peut protéger les bagages. Le contrat dit dans quels cas et avec quelles limites.' },
  { id: 'pneu', road: 1, title: 'Pneu à plat !', win: 'Roue changée', what: 'Pneu à plat', cover: AUTO, tip: 'Une assurance auto avec assistance peut envoyer quelqu’un pour changer la roue. ' + CT },
  { id: 'annule', title: 'Voyage annulé !', win: 'Nouveau départ', what: 'Voyage annulé', cover: 'Assurance annulation', tip: 'Une assurance annulation sert quand un voyage prévu à l’étranger ne peut plus se faire. Les raisons acceptées sont écrites dans le contrat.' },
  { id: 'cles', road: 1, title: 'Clés enfermées !', win: 'Voiture ouverte', what: 'Clés enfermées', cover: AUTO, tip: 'Clés restées dans la voiture : une assurance auto avec assistance peut aider à l’ouvrir. ' + CT },
  { id: 'sol', title: 'Sol glissant !', win: 'Cheville protégée', what: 'Cheville tordue', cover: 'Assurance accidents', tip: 'Une assurance accidents peut aider après une chute ou une cheville tordue. ' + CT },
  { id: 'sec', road: 1, title: 'Panne sèche !', win: 'Plein livré', what: 'Panne sèche', cover: AUTO, tip: 'Plus de carburant : une assurance auto avec assistance peut en faire livrer. ' + CT },
  { id: 'brise', road: 1, title: 'Pare-brise fêlé !', win: 'Vitre remplacée', what: 'Pare-brise fêlé', cover: 'Garantie bris de glace', tip: 'Une assurance auto avec garantie bris de glace peut aider à réparer ou à remplacer une vitre. ' + CT }
];
const pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
const Road = {
  reset(tuto) {
    Object.assign(this, { obs: [], coins: [], items: [], boxes: [], gates: [], side: [[], []], rows: [], next: 34, safe: 1, block: [0, 0, 0], evs: [], evN: save.ev | 0, evAt: 130, lastItem: 0, board: null, sideEnd: [-12, -12], lamp: 0 });
    if (tuto) this.tutorial();
  },
  add(k, lane, w, o = {}) { const q = { k, lane, w, ev: this.now, ...KIND[k], ...o }; this.obs.push(q); return q; },
  line(lane, w, n, y = 0, arc) { for (let i = 0; i < n; i++) this.coins.push({ lane, w: w + i * 1.5, y: arc ? Math.sin((i + .5) / n * Math.PI) * 1.9 : y, roof: !!y }); },
  row(w, lane, act) { this.rows.push({ w, lane, act }); },
  tutorial() {
    this.hints = [{ w: 30, a: 'side', t: 'Glisse à gauche ou à droite' }, { w: 56, a: 'up', t: 'Glisse vers le haut' }, { w: 82, a: 'down', t: 'Glisse vers le bas' }, { w: 112, a: 'call', t: 'Double appui : appelle l’assistance' }];
    this.add('pile', 1, 30); this.row(30, 0); this.line(0, 24, 6); for (const l of [0, 1, 2]) { this.add('haie', l, 56); this.add('fil', l, 82); this.add('pile', l, 112); } this.row(56, 0, 'up'); this.row(82, 0, 'down'); this.row(112, 0, 'call'); this.line(1, 62, 8); this.line(1, 92, 8); this.next = 140; this.evAt = 150;
  },
  // Avance la construction jusqu'à la distance « lim ». v : vitesse
  grow(lim, v) {
    while (this.next < lim) {
      const w = this.next, hard = Math.min(1, w / 1800), ev = this.now = this.evs.find(e => !e.done && w >= e.w0 && w < e.w1);
      if (w > this.evAt) { const e = EVENTS[this.evN++ % EVENTS.length]; this.evs.push({ ...e, w0: w + 14, w1: w + 14 + v * 9 }); this.evAt = w + v * 9 + rnd(190, 250); this.next += 16; this.line(this.safe, w, 6); this.row(w, this.safe); continue; }
      const gap = Math.max(12, v * (1.16 - hard * .3)), free = [0, 1, 2].filter(l => this.block[l] <= w);
      // la voie sûre bouge d'une case au plus, donc il y a toujours un passage
      const opt = [this.safe - 1, this.safe + 1, this.safe].filter(l => free.includes(l)), old = this.safe; this.safe = Math.random() < .3 && opt.includes(old) ? old : pick(opt.length ? opt : [old]);
      const s = this.safe; let act = '';
      if (ev?.id === 'annule') { for (const l of [0, 1, 2]) if (l !== s) this.add('panneau', l, w); }
      else if (ev?.road) { // la voiture à dépanner est au bout de la zone, visible dès le début
        const o = free.filter(l => l !== s);
        if (w > ev.w0 + v * 2.2 && o.length) { const l = pick(o); this.add('a_' + ev.id, l, w, { full: 1, hero: 1 }); for (const n of o) if (n !== l) this.add(pick(['voit', 'voit2', 'cones']), n, w); ev.w1 = w + 4; }
        else { for (const l of o) if (Math.random() < .7) this.add(pick(['voit', 'voit2', 'cones', 'pneus']), l, w); if (Math.random() < .3) { act = 'up'; this.add(pick(['cones', 'pneus']), s, w); } }
      }
      else if (ev?.id === 'valise') { for (const l of [0, 1, 2]) if (l !== s && Math.random() < .85) this.add('case' + (1 + Math.random() * 3 | 0), l, w); if (Math.random() < .3) { act = 'up'; this.add('sacs', s, w); } }
      else if (ev?.id === 'sol') { for (const l of free) if (l !== s) this.add(Math.random() < .6 ? 'seaux' : 'pile', l, w); if (Math.random() < .5) { act = 'up'; this.add('seaux', s, w); } }
      else {
        const house = w > 60 && free.length === 3 && Math.random() < .3 + hard * .15;
        if (house) { const L = pick([12, 16, 20]), out = [0, 1, 2].filter(l => l !== s), n = Math.random() < .35 + hard * .35 ? 2 : 1; if (n < 2) out.splice(Math.random() * 2 | 0, 1); for (const l of out) { const ramp = Math.random() < .5; this.boxes.push({ lane: l, a: w, b: w + L, ramp, c: Math.random() * 3 | 0 }); this.block[l] = w + L + 5; if (ramp) { this.line(l, w + 1, 3, BH * .55); this.line(l, w + 6, Math.floor((L - 7) / 1.5), BH); } } }
        else {
          const r = Math.random(); if (r < .3 + hard * .1) { act = 'up'; this.add(pick(LOW), s, w); } else if (r < .52 + hard * .16) { act = 'down'; this.add('fil', s, w); }
          for (const l of free) if (l !== s && Math.random() < .55 + hard * .35) this.add(Math.random() < .5 ? pick(FULL) : Math.random() < .5 ? 'fil' : pick(LOW), l, w);
        }
      }
      this.row(w, s, act);
      if (act === 'up' && Math.random() < .7) this.line(s, w - 3.8, 6, 0, true); else if (Math.random() < .75) this.line(s, w + (act === 'down' ? -3 : 2), Math.min(6, (gap - 5) / 1.5 | 0));
      if (w - this.lastItem > 150 && !ev && Math.random() < .5) { this.lastItem = w; this.items.push({ k: pick(['tel', 'i1', 'i2', 'i3', 'i2']), lane: s, w: w + gap * .55 }); }
      this.next += gap;
    }
    // maisons des deux côtés, arches et lampadaires
    for (const i of [0, 1]) while (this.sideEnd[i] < lim + 20) { const a = this.sideEnd[i], L = pick([6, 8, 8, 10]); if (Math.random() < .2) { this.side[i].push({ a: a + 1, b: a + 5, tree: pick(['palm', 'orange', 'palm']) }); this.sideEnd[i] += 6; } else { this.side[i].push({ a, b: a + L, h: rnd(3.4, 8.2), c: Math.random() * 4 | 0, s: Math.random() * 99 | 0, lamp: Math.random() < .35 }); this.sideEnd[i] += L; } }
    const g = this.gates.at(-1)?.w ?? 0; if (g + 150 < lim) this.gates.push({ w: g + 150 });
  },
  prune(d) { const k = o => (o.b ?? o.w) > d - 7; for (const n of ['obs', 'coins', 'items', 'boxes', 'gates', 'rows']) this[n] = this[n].filter(k); this.side = this.side.map(s => s.filter(k)); this.evs = this.evs.filter(e => e.w1 > d - 60); }
};
