// Globe du Pack Diaspora : un léger balancement centré entre l'Atlantique et la Méditerranée, des vols qui rejoignent Alger.
{
  const cadre = document.querySelector('.globe'), toile = cadre.querySelector('canvas'), bouton = cadre.querySelector('.pause'), c = toile.getContext('2d');
  const { terres, algerie, pays } = JSON.parse(cadre.querySelector('script').textContent);
  const RAD = Math.PI / 180, ALGER = [3.06, 36.75], INCLINE = 34 * RAD, si = Math.sin(INCLINE), co = Math.cos(INCLINE);
  const COUL = { mer: '#143029', terre: '#2F6456', papier: '#ECEDE7', orange: '#F38F1E' };
  const vers = (lo, la) => [Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD), Math.cos(la * RAD) * Math.cos(lo * RAD)];
  const lire = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(vers(a[i], a[i + 1])); return o; };
  const sol = terres.map(lire), dz = lire(algerie), but = vers(...ALGER);
  // Chaque vol suit le plus court chemin, un peu au-dessus du sol
  const vols = pays.map(([nom, lo, la]) => {
    const a = vers(lo, la), w = Math.acos(a[0] * but[0] + a[1] * but[1] + a[2] * but[2]), h = .05 + w * .22;
    return { nom, a, pts: Array.from({ length: 41 }, (_, i) => { const t = i / 40, k = Math.sin((1 - t) * w) / Math.sin(w), l = Math.sin(t * w) / Math.sin(w), m = 1 + h * Math.sin(Math.PI * t); return a.map((v, j) => (v * k + but[j] * l) * m); }) };
  });
  let T = 0, R = 0, cs = 1, ss = 0;
  const tourner = ([x, y, z]) => { const X = x * cs - z * ss, Z = x * ss + z * cs; return [T / 2 + X * R, T / 2 - (y * co - Z * si) * R, y * si + Z * co]; };
  const forme = (pts, coul) => {
    let vu = false; c.beginPath();
    pts.forEach((p, i) => { let [x, y, z] = tourner(p); if (z < 0) { const d = Math.hypot(x - T / 2, y - T / 2) || 1; x = T / 2 + (x - T / 2) / d * R; y = T / 2 + (y - T / 2) / d * R; } else vu = true; i ? c.lineTo(x, y) : c.moveTo(x, y); });
    if (vu) { c.fillStyle = coul; c.fill(); }
  };
  const trait = (pts, de, a, larg, alpha) => { c.globalAlpha = alpha; c.lineWidth = larg; c.beginPath(); let leve = true; for (let t = de; ; t = Math.min(t + 1, a)) { const i = Math.min(Math.floor(t), 39), f = t - i, p = pts[i].map((v, j) => v + (pts[i + 1][j] - v) * f), [x, y, z] = tourner(p); if (z < 0 && Math.hypot(x - T / 2, y - T / 2) < R) leve = true; else { leve ? c.moveTo(x, y) : c.lineTo(x, y); leve = false; } if (t >= a) break; } c.stroke(); c.globalAlpha = 1; };
  const point = (p, r, coul) => { const [x, y, z] = tourner(p); if (z < 0) return; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = coul; c.fill(); return [x, y]; };
  const nommer = (texte, x, y, taille, cote) => { c.font = `700 ${taille}px "DM Sans",sans-serif`; c.textAlign = cote; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = COUL.mer; c.strokeText(texte, x, y); c.fillStyle = COUL.papier; c.fillText(texte, x, y); };
  const DUREE = 2600;
  let choisi = -1, temps = 0;
  function dessiner(fixe) {
    const d = Math.min(devicePixelRatio || 1, 2), l = toile.clientWidth; if (!l) return;
    if (toile.width !== Math.round(l * d)) toile.width = toile.height = Math.round(l * d);
    c.setTransform(d, 0, 0, d, 0, 0); T = l; R = l * .47; c.clearRect(0, 0, l, l);
    const angle = (24 - 15 * Math.sin(temps / 5200)) * RAD; cs = Math.cos(angle); ss = -Math.sin(angle);
    c.beginPath(); c.arc(T / 2, T / 2, R, 0, 7); c.fillStyle = COUL.mer; c.fill();
    c.save(); c.clip(); sol.forEach(p => forme(p, COUL.terre)); forme(dz, COUL.papier); c.restore();
    c.strokeStyle = COUL.orange; c.lineCap = 'round';
    const actif = fixe ? -1 : choisi >= 0 ? choisi : Math.floor(temps / DUREE) % vols.length, t = fixe ? 1 : (temps % DUREE) / DUREE;
    vols.forEach((v, i) => trait(v.pts, 0, 40, i === actif ? 2.6 : 1.8, i === actif || fixe ? 1 : .6));
    vols.forEach((v, i) => point(v.a, i === actif ? 5 : 3.5, COUL.papier));
    const [ax, ay] = point(but, 6, COUL.orange) || [0, 0];
    if (actif >= 0) {
      const u = Math.min(t / .8, 1), e = u * u * (3 - 2 * u) * 40; trait(vols[actif].pts, Math.max(e - 5, 0), Math.max(e, .1), 6, 1);
      if (t > .8) { c.globalAlpha = (1 - t) * 5; c.lineWidth = 2.5; c.beginPath(); c.arc(ax, ay, 6 + (t - .8) * 80, 0, 7); c.stroke(); c.globalAlpha = 1; }
    }
    c.font = `700 ${l < 300 ? 15 : 18}px "DM Sans",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = COUL.papier; c.strokeText('الجزائر', ax, ay + (l < 300 ? 21 : 26)); c.fillStyle = COUL.mer; c.fillText('الجزائر', ax, ay + (l < 300 ? 21 : 26));
    const noms = fixe ? [1, 3] : [actif];
    noms.forEach(i => { const [x, y] = tourner(vols[i].a), g = x < T * .3 || pays[i][1] > 10; nommer(vols[i].nom, g ? x - (pays[i][1] > 10 ? 0 : 6) : x, y - 12 + (i === 3 ? 34 : 0), l < 300 ? 16 : 19, pays[i][1] > 10 ? 'center' : g ? 'left' : 'center'); });
  }
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let vu = false, marche = !calme, avant = 0, suite = 0;
  const image = h => { suite = 0; if (!vu || !marche) return; temps += Math.min(h - (avant || h), 60); avant = h; dessiner(); suite = requestAnimationFrame(image); };
  const partir = () => { avant = 0; if (!suite && vu && marche) suite = requestAnimationFrame(image); };
  const regler = () => { bouton.classList.toggle('arret', !marche); bouton.setAttribute('aria-label', marche ? 'إيقاف الكرة الأرضية' : 'تحريك الكرة الأرضية'); };
  new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu && !marche) dessiner(!temps); partir(); }).observe(toile);
  bouton.hidden = false; regler(); bouton.addEventListener('click', () => { marche = !marche; regler(); partir(); });
  // Toucher ou survoler un pays montre son vol et son nom
  toile.addEventListener('pointermove', ev => {
    const b = toile.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
    let pres = 26, i = -1; vols.forEach((v, k) => { const [a, o] = tourner(v.a), d = Math.hypot(a - x, o - y); if (d < pres) { pres = d; i = k; } });
    if (i !== choisi) { choisi = i; if (i >= 0) temps -= temps % DUREE; if (!marche) dessiner(i < 0 && !temps); }
  });
  toile.addEventListener('pointerleave', () => { choisi = -1; });
  addEventListener('resize', () => { if (vu && !marche) dessiner(!temps); });
  document.fonts?.ready.then(() => { if (vu && !marche) dessiner(!temps); });
}
