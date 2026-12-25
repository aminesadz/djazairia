// Plan 3D de l'espace (page « Louer l'espace »). Chargé seulement quand on approche du plan.
// La disposition vient de data/plan.json ; aucune cote n'est écrite ici.
{
  const zone = document.querySelector('.plan'), scene3d = zone.querySelector('.plan-vue'), plan = JSON.parse(zone.querySelector('.plan-donnees').textContent);
  const T = THREE, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const C = { papier: '#ECEDE7', blanc: '#F8F9F5', foret: '#1F473E', nuit: '#143029', orange: '#F38F1E', menthe: '#3DDC97', bois: '#C98B52', siege: '#D9D2C3', rideau: '#6E1E2B', mer: '#2F86B5' };
  const MUR = 1.35, EP = .2, pieces = plan.pieces, X = Math.max(...pieces.map(p => p.x + p.l)), Z = Math.max(...pieces.map(p => p.z + p.p));

  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap; rendu.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 200);
  scene.add(new T.HemisphereLight('#ffffff', '#c9b79c', 2.1));
  const soleil = new T.DirectionalLight('#fff1d8', 2.6);
  soleil.position.set(X / 2 - 11, 20, Z / 2 - 14); soleil.target.position.set(X / 2, 0, Z / 2); soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048); Object.assign(soleil.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03;
  scene.add(soleil, soleil.target);

  // Un « lot » dessine toutes les formes semblables en une seule fois : fluide même sur téléphone
  const FORMES = { boite: new T.BoxGeometry(1, 1, 1), rond: new T.CylinderGeometry(.5, .5, 1, 20), boule: new T.SphereGeometry(.5, 16, 12), corps: new T.CapsuleGeometry(.5, 1, 4, 12) };
  const matiere = new T.MeshLambertMaterial({ color: '#ffffff' });
  const lot = () => {
    const f = {}, o = new T.Object3D();
    const pose = (forme, couleur, x, y, z, l, h, p, tour = 0) => { o.position.set(x, y, z); o.scale.set(l, h, p); o.rotation.y = tour; o.updateMatrix(); (f[forme] ||= []).push([o.matrix.clone(), couleur]); };
    const groupe = () => {
      const g = new T.Group(), c = new T.Color();
      for (const [k, l] of Object.entries(f)) { const m = new T.InstancedMesh(FORMES[k], matiere, l.length); l.forEach(([mat, t], i) => { m.setMatrixAt(i, mat); m.setColorAt(i, c.set(t)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
      return g;
    };
    return { pose, groupe };
  };

  // Sols : carreaux de ciment dessinés
  const carreau = sol => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const poly = (coul, n, r1, r2, t = 0) => { g.fillStyle = coul; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + t, r = i % 2 ? r2 : r1; g.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); } g.fill(); };
    const fond = f => { g.fillStyle = f; g.fillRect(0, 0, 128, 128); };
    if (sol === 'rouge') { fond('#E3D6BF'); g.fillStyle = '#9A4A36'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); g.strokeStyle = '#4A3A34'; g.lineWidth = 4; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); }
    else if (sol === 'bleu') { fond('#7A4438'); poly('#4F83A8', 24, 60, 60); poly('#EADFC8', 8, 50, 24); poly('#7A4438', 8, 14, 8); }
    else if (sol === 'moquette') { fond('#A9A49B'); g.fillStyle = '#A09B92'; for (let i = 0; i < 64; i++) g.fillRect(i * 37 % 128, i * 53 % 128, 5, 5); }
    else if (sol === 'blanc') { fond('#EFEDE8'); g.strokeStyle = '#D8D4CB'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); }
    else { fond('#CFC7B6'); poly('#8E9CA3', 4, 62, 40); poly('#E9E1CF', 4, 38, 20, Math.PI / 4); poly('#B4693F', 4, 14, 9); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const sols = pieces.map(p => {
    const t = carreau(p.sol); t.repeat.set(p.l / .8, p.p / .8);
    const m = new T.Mesh(new T.PlaneGeometry(p.l, p.p), new T.MeshLambertMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x + p.l / 2, .01, p.z + p.p / 2); m.receiveShadow = true; m.userData.piece = p; scene.add(m); return m;
  });

  // Salles choisies dans le formulaire de location : leur sol passe à l'orange
  const teinter = () => { let l = []; try { l = JSON.parse(zone.dataset.choisies || '[]') } catch {} for (const m of sols) { const p = m.userData.piece, nom = p.nom || pieces.find(q => q.id === p.aile)?.nom, o = l[0] === '*' || (nom && l.includes(nom)); m.material.color.set(o ? C.orange : '#ffffff'); m.material.emissive.set(o ? '#7a3f00' : '#000000'); } };
  teinter(); zone.addEventListener('choix', () => { teinter(); dessiner(); });

  // Murs coupés à mi-hauteur : on réunit les bords des pièces, puis on retire les ouvertures
  const bati = lot(), vitres = [];
  const mur = (sens, ligne, a, b) => {
    if (b - a < .02) return; const m = (a + b) / 2, l = b - a;
    const pose = (c, y, h, e) => sens === 'x' ? bati.pose('boite', c, m, y, ligne, l, h, e) : bati.pose('boite', c, ligne, y, m, e, h, l);
    pose(C.blanc, MUR / 2, MUR, EP); pose(C.orange, MUR + .025, .05, EP + .02); pose(C.nuit, .06, .12, EP + .03);
  };
  const lignes = {};
  for (const p of pieces) for (const [s, v, a, b] of [['x', p.z, p.x, p.x + p.l], ['x', p.z + p.p, p.x, p.x + p.l], ['z', p.x, p.z, p.z + p.p], ['z', p.x + p.l, p.z, p.z + p.p]]) (lignes[s + '|' + Math.round(v * 100) / 100] ||= []).push([a, b]);
  for (const [cle, traits] of Object.entries(lignes)) {
    const [s, v] = cle.split('|'), unis = [];
    traits.sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { const d = unis[unis.length - 1]; d && a <= d[1] + .01 ? d[1] = Math.max(d[1], b) : unis.push([a, b]); });
    const trous = plan.ouvertures.filter(o => o.sens === s && Math.abs((s === 'x' ? o.z : o.x) - v) < .06).map(o => { const m = s === 'x' ? o.x : o.z; return [m - o.l / 2, m + o.l / 2, o]; }).sort((a, b) => a[0] - b[0]);
    for (const [a, b] of unis) { let d = a - EP / 2; for (const [i, j] of trous) if (i > a && j < b) { mur(s, +v, d, i); d = j; } mur(s, +v, d, b + EP / 2); }
  }
  for (const o of plan.ouvertures.filter(o => o.type === 'fenetre')) {
    const ax = (d, y, h, l, c, e = .07) => o.sens === 'x' ? bati.pose('boite', c, o.x + d, y, o.z, l, h, e) : bati.pose('boite', c, o.x, y, o.z + d, e, h, l);
    for (const d of [-o.l / 2 + .04, 0, o.l / 2 - .04]) ax(d, MUR / 2, MUR, .08, C.blanc);
    ax(0, MUR, .06, o.l, C.blanc); if (o.rideau !== false) for (const d of [-1, 1]) { const dehors = o.sens === 'x' ? (o.z < Z / 2 ? .2 : -.2) : (o.x < X / 2 ? .2 : -.2), x = o.sens === 'x' ? o.x + d * (o.l / 2 + .16) : o.x + dehors, z = o.sens === 'x' ? o.z + dehors : o.z + d * (o.l / 2 + .16); bati.pose('boite', C.rideau, x, MUR / 2, z, o.sens === 'x' ? .3 : .12, MUR, o.sens === 'x' ? .12 : .3); }
    vitres.push([o.x, o.z, o.l, o.sens]);
  }
  const verre = new T.MeshLambertMaterial({ color: '#BFE3F2', transparent: true, opacity: .38, depthWrite: false });
  for (const [x, z, l, s] of vitres) { const m = new T.Mesh(FORMES.boite, verre); m.position.set(x, MUR / 2, z); m.scale.set(s === 'x' ? l : .02, MUR - .1, s === 'x' ? .02 : l); scene.add(m); }

  // Balcons, dalle, mer et bateaux
  for (const b of plan.balcons) {
    bati.pose('boite', C.papier, b.x + b.l / 2, -.1, -b.p / 2, b.l, .2, b.p);
    bati.pose('boite', C.nuit, b.x + b.l / 2, .95, -b.p + .05, b.l, .06, .06);
    for (let x = b.x + .03; x <= b.x + b.l; x += .2) bati.pose('boite', C.nuit, x, .45, -b.p + .05, .03, 1, .03);
    for (const x of [b.x + .03, b.x + b.l - .03]) bati.pose('boite', C.nuit, x, .95, -b.p / 2, .06, .06, b.p);
  }
  for (const p of pieces) bati.pose('boite', C.blanc, p.x + p.l / 2, -.32, p.z + p.p / 2, p.l + .3, .62, p.p + .3);
  bati.pose('boite', C.mer, X / 2, -1.1, -5, X + 5, .3, 6);
  for (const [x, z, k, c] of [[4, -4.4, 1, C.blanc], [13.6, -5.6, 1.5, C.orange]]) { bati.pose('boite', c, x, -.75, z, 2 * k, .4, .55 * k); bati.pose('boite', C.papier, x + .5 * k, -.4, z, .7 * k, .4, .4 * k); bati.pose('rond', C.nuit, x + .5 * k, -.1, z, .16 * k, .35, .16 * k); }
  // Cheminées et plantes, visibles sur les photos
  for (const c of plan.cheminees) { const bloc = (d, y, h, l, e, t) => c.sens === 'z' ? bati.pose('boite', t, c.x + c.vers * d, y, c.z, e, h, l) : bati.pose('boite', t, c.x, y, c.z + c.vers * d, l, h, e); bloc(.3, .55, 1.1, 1.5, .38, c.couleur); bloc(.47, .42, .75, .85, .08, C.nuit); }
  const plante = (x, z) => { bati.pose('rond', '#7A4438', x, .2, z, .34, .4, .34); for (const [i, j, h] of [[0, 0, .85], [.16, .1, .65], [-.14, .12, .7], [.02, -.17, .6]]) bati.pose('boule', '#3E7D4F', x + i, h, z + j, .34, .5, .34); };
  for (const p of pieces) if (p.nom) plante(p.x + p.l - .45, p.z + p.p - .45);
  scene.add(bati.groupe());

  // Ambiances. En « réunion », un siège dessiné = une place annoncée.
  const TABLEAUX = ['#F38F1E', '#3DDC97', '#2F86B5', '#9A4A36', '#E8C547', '#1F473E', '#C4566B'];
  const meubles = () => {
    const l = lot(), pris = [];
    const chaise = (x, z, t = 0) => { const s = Math.sin(t), c = Math.cos(t); l.pose('boite', C.siege, x, .45, z, .42, .08, .42, t); l.pose('boite', C.bois, x + s * .2, .72, z + c * .2, .4, .36, .05, t); for (const [i, j] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) l.pose('boite', C.bois, x + i * c + j * s, .21, z - i * s + j * c, .04, .42, .04, t); };
    const table = (x, z, w, d) => { l.pose('boite', '#FFFFFF', x, .74, z, w, .05, d); for (const i of [-1, 1]) for (const j of [-1, 1]) l.pose('boite', C.bois, x + i * (w / 2 - .06), .36, z + j * (d / 2 - .06), .06, .72, .06); pris.push([x, z, Math.hypot(w, d) / 2]); };
    const mange = (x, z) => { l.pose('rond', C.blanc, x, .55, z, .62, 1.1, .62); l.pose('rond', C.foret, x, 1.11, z, .72, .04, .72); l.pose('rond', C.orange, x, 1.2, z, .1, .16, .1); pris.push([x, z, .5]); };
    const toile = (i, x, y, z, w, h, sens) => { const [a, c] = [TABLEAUX[i % 7], TABLEAUX[(i * 3 + 2) % 7]]; const p = (co, k, e, dy = 0) => l.pose('boite', co, x, y + dy, z, sens === 'x' ? w * k : e, h * k, sens === 'x' ? e : w * k); p(C.nuit, 1, .05); p(a, .9, .07); l.pose('boite', c, x, y - h * .16, z, sens === 'x' ? w * .5 : .085, h * .36, sens === 'x' ? .085 : w * .5); };
    const gens = (p, n, graine) => { let s = graine; const r = () => (s = s * 16807 % 2147483647) / 2147483647, ici = []; for (let k = 0; k < 300 && ici.length < n; k++) { const x = p.x + .6 + r() * (p.l - 1.2), z = p.z + .6 + r() * (p.p - 1.2); if (pris.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + .25) || ici.some(q => Math.hypot(q[0] - x, q[1] - z) < .62)) continue; ici.push([x, z]); const h = 1.5 + r() * .2, co = [C.foret, C.nuit, C.orange, C.menthe, C.papier, '#2F5D77'][Math.floor(r() * 6)]; l.pose('corps', co, x, h * .42, z, .36, h * .42, .3, r() * 3); l.pose('boule', ['#E2B48F', '#C68B63', '#8D5A3B'][Math.floor(r() * 3)], x, h * .96, z, .24, .28, .24); } };
    const buffet = p => { const x = p.x + p.l - 1.65, z = p.z + .45, vert = '#3F5650'; l.pose('boite', vert, x, .45, z, 2.9, .9, .6); l.pose('boite', C.nuit, x, .92, z, 2.94, .05, .64); l.pose('boite', vert, x + .35, .5, z + 1.45, 2.2, 1, .5); l.pose('boite', C.nuit, x + .35, 1.02, z + 1.45, 2.26, .05, .56); for (let i = 0; i < 5; i++) l.pose('rond', i % 2 ? C.orange : C.menthe, x - .45 + i * .4, 1.09, z + 1.45, .28, .08, .28); pris.push([x - .8, z + .7, 1.1], [x + .3, z + .7, 1.1], [x + 1, z + .7, 1.1]); };
    return { l, chaise, table, mange, toile, gens, buffet, pris };
  };
  const libre = (p, x) => !plan.ouvertures.some(o => o.sens === 'x' && Math.abs(o.z - p.z - p.p) < .06 && Math.abs(o.x - x) < o.l / 2 + .45) && !plan.cheminees.some(c => c.sens === 'x' && Math.abs(c.z - p.z - p.p) < .06 && Math.abs(c.x - x) < 1.2);
  const accroche = m => { let i = 0; for (const p of pieces) if (p.nom) for (const k of [.2, .5, .8]) { const x = p.x + p.l * k; if (libre(p, x)) m.toile(i++, x, .85, p.z + p.p - EP / 2 - .04, .8, .62, 'x'); } };
  const AMBIANCES = {
    reunion: m => {
      for (const p of pieces) {
        const cx = p.x + p.l / 2, cz = p.z + p.p / 2;
        if (p.disposition === 'rangees') { const col = p.l < 8 ? 9 : 10, e = p.l < 8 ? .58 : .66; for (let i = 0; i < p.places; i++) m.chaise(cx + (i % col - (col - 1) / 2) * e + (i % col < col / 2 ? -.15 : .15), p.z + 1.75 + Math.floor(i / col) * .82, 0); m.l.pose('boite', '#FFFFFF', cx, 1.05, p.z + .3, 2.4, 1.2, .06); }
        if (p.disposition === 'u') { const n = p.places, fond = n % 2 ? 7 : p.l < 5.5 ? 4 : 6, cote = (n - fond) / 2, pas = Math.min(.62, (p.p - 1.7) / cote), larg = fond * .6, z0 = cz - cote * pas / 2 - .35; for (let i = 0; i < cote; i++) for (const s of [-1, 1]) m.chaise(cx + s * (larg / 2 + .5), z0 + (i + .5) * pas, s * Math.PI / 2); for (const s of [-1, 1]) m.table(cx + s * (larg / 2 - .1), cz - .35, .7, cote * pas); m.table(cx, z0 + cote * pas + .2, larg + .5, .7); for (let i = 0; i < fond; i++) m.chaise(cx + (i - (fond - 1) / 2) * .6, z0 + cote * pas + .85, 0); }
        if (p.disposition === 'ilots') { let reste = p.places; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + i * 1.4 - .15, z = cz + j * 1.25 - .1; m.table(x, z, 1.4, .7); for (const [a, d, t] of [[-.35, .6, 0], [.35, .6, 0], [-.35, -.6, Math.PI], [.35, -.6, Math.PI]]) if (reste-- > 0) m.chaise(x + a, z + d, t); } }
        if (p.disposition === 'table') { m.table(cx, cz, 1.1, 2.4); for (let i = 0; i < p.places; i++) m.chaise(cx + (i % 2 ? .85 : -.85), cz + (Math.floor(i / 2) - 1) * .75, i % 2 ? Math.PI / 2 : -Math.PI / 2); }
        if (p.disposition === 'buffet') { m.buffet(p); m.mange(cx - .9, cz + 1.4); m.mange(cx + 1, cz + 1.4); }
      }
    },
    reception: m => {
      pieces.forEach((p, k) => {
        if (p.disposition === 'buffet') m.buffet(p);
        if (p.nom && p.disposition !== 'buffet') { const n = p.l > 9 ? 4 : p.l > 8 ? 3 : p.l > 5 ? 2 : 1; for (let i = 0; i < n; i++) m.mange(p.x + p.l * (i + 1) / (n + 1) - (n === 1 ? .5 : 0), p.z + p.p * (i % 2 ? .66 : .36)); }
        if (p.nom || p.disposition === 'hall') m.gens(p, p.nom ? Math.round(p.l * p.p / 5) : 6, 77 + k * 131);
      });
      accroche(m);
    },
    exposition: m => {
      let i = 3;
      pieces.forEach((p, k) => {
        if (p.disposition === 'buffet') m.buffet(p);
        else if (p.nom) { const n = p.l > 9 ? 3 : p.l > 5 ? 2 : 1; for (let j = 0; j < n; j++) { const x = p.x + p.l * (j + 1) / (n + 1), z = p.z + p.p * .48; m.l.pose('boite', C.blanc, x, .85, z, .14, 1.7, 2.2); m.pris.push([x, z - .7, .5], [x, z + .7, .5], [x, z, .5]); for (const s of [-1, 1]) for (const d of [-.52, .52]) m.toile(i++, x + s * .08, 1, z + d, .8, .95, 'z'); } }
        if (p.nom || p.disposition === 'hall') m.gens(p, p.nom ? Math.round(p.l * p.p / 9) : 3, 19 + k * 97);
      });
      accroche(m);
    },
  };
  let decor;
  const ambiance = nom => {
    if (decor) { scene.remove(decor); decor.children.forEach(m => m.dispose()); }
    const m = meubles(); for (const p of pieces) if (p.disposition === 'bureau') { const x = p.x + p.l / 2, z = p.z + p.p / 2; m.table(x, z, 1.8, .8); m.chaise(x, z + .7, 0); m.chaise(x, z - .7, Math.PI); } AMBIANCES[nom](m); decor = m.l.groupe(); scene.add(decor);
    zone.querySelectorAll('[data-ambiance]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ambiance === nom)); rendu.shadowMap.needsUpdate = true; dessiner();
  };

  // Caméra : elle vise tout l'espace ou une pièce
  const vue = { x: 0, z: 0, d: 40, a: 0, h: 0 }; let but = { ...vue }, choix = '', zoom = 1, base, attente = 0, L = 1, H = 1;
  const angle = () => L > H * 1.1 ? -1.12 : -.3; // écran large : l'espace s'étire dans la largeur
  const cadrer = () => {
    const p = pieces.find(q => q.id === choix), demi = p ? Math.max(p.l, p.p) * .78 : Math.hypot(X, Z) / 2 * (L > H * 1.1 ? 1.04 : .9);
    const tan = Math.tan(camera.fov * Math.PI / 360), d = Math.max(demi / (tan * camera.aspect), demi * .82 / tan);
    but.x = p ? p.x + p.l / 2 : X / 2; but.z = p ? p.z + p.p / 2 : Z / 2 + (L > H * 1.1 ? -.5 : .8); but.d = d / zoom; base = { x: but.x, z: but.z, d };
  };
  const etiquettes = [...scene3d.querySelectorAll('.plan-nom')], v3 = new T.Vector3();
  const peindre = () => {
    attente = 0; let bouge = false;
    for (const k in vue) { const e = but[k] - vue[k]; if (Math.abs(e) > .002 && !calme) { vue[k] += e * .14; bouge = true; } else vue[k] = but[k]; }
    camera.position.set(vue.x + vue.d * Math.sin(vue.a) * Math.cos(vue.h), vue.d * Math.sin(vue.h), vue.z + vue.d * Math.cos(vue.a) * Math.cos(vue.h));
    camera.lookAt(vue.x, 0, vue.z); rendu.render(scene, camera);
    for (const n of etiquettes) { const p = pieces.find(q => q.id === n.dataset.piece); v3.set(p ? p.x + p.l / 2 : X / 2, p ? 1.75 : -.9, p ? p.z + p.p / 2 : -5.2).project(camera); n.style.transform = `translate(${((v3.x + 1) / 2 * L).toFixed(1)}px,${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; }
    if (bouge) dessiner();
  };
  const dessiner = () => { attente ||= requestAnimationFrame(peindre); };
  const choisir = id => {
    choix = id; zoom = 1; scene3d.dataset.zoom = 1; cadrer();
    zone.querySelectorAll('[data-piece]').forEach(x => { if (x.matches('button')) x.setAttribute('aria-pressed', x.dataset.piece === id); });
    zone.querySelectorAll('[data-fiche]').forEach(x => x.hidden = x.dataset.fiche !== id); dessiner();
  };

  const toile = rendu.domElement;
  // Zoom : le point du sol visé par la souris reste sous elle ; en reculant, la vue se recentre. Rend faux quand la limite est atteinte.
  const ZOOM = [.7, 4], visee = new T.Raycaster();
  const zoomer = (f, ev) => {
    const avant = zoom; zoom = Math.min(ZOOM[1], Math.max(ZOOM[0], zoom * f)); if (Math.abs(zoom - avant) < 1e-4) return false;
    f = zoom / avant;
    if (f > 1 && ev) {
      const c = toile.getBoundingClientRect(); visee.setFromCamera(new T.Vector2((ev.clientX - c.left) / c.width * 2 - 1, 1 - (ev.clientY - c.top) / c.height * 2), camera);
      const { origin: o, direction: v } = visee.ray, k = -o.y / v.y;
      if (k > 0) { but.x += (Math.min(X, Math.max(0, o.x + v.x * k)) - but.x) * (1 - 1 / f); but.z += (Math.min(Z, Math.max(0, o.z + v.z * k)) - but.z) * (1 - 1 / f); }
    } else if (f < 1) { const k = zoom <= 1 ? 1 : (avant - zoom) / (avant - 1); but.x += (base.x - but.x) * k; but.z += (base.z - but.z) * k; }
    but.d = base.d / zoom; scene3d.dataset.zoom = zoom.toFixed(2); dessiner(); return true;
  };
  // Molette et trackpad. Un défilement commencé hors du plan continue de faire défiler la page ; une fois la limite atteinte, le geste suivant la fait défiler aussi.
  let dehors = -1e9, dernier = -1e9;
  addEventListener('wheel', ev => { if (!scene3d.contains(ev.target)) dehors = ev.timeStamp; }, { passive: true });
  scene3d.addEventListener('wheel', ev => {
    const pince = ev.ctrlKey || ev.metaKey, t = ev.timeStamp;
    if (!pince && t - dehors < 220) { dehors = t; return; }
    if (!ev.deltaY) return;
    const pas = Math.max(-120, Math.min(120, ev.deltaY * [1, 18, 120][ev.deltaMode])), suite = t - dernier < 400;
    if (zoomer(Math.exp(-pas * (pince ? .012 : .0022)), ev) || pince || suite) { ev.preventDefault(); dernier = t; } else dehors = t;
  }, { passive: false });
  // Pincement dans Safari
  let echelle = 1;
  scene3d.addEventListener('gesturestart', ev => { ev.preventDefault(); echelle = 1; });
  scene3d.addEventListener('gesturechange', ev => { ev.preventDefault(); if (doigts.size) return; zoomer(ev.scale / echelle, ev); echelle = ev.scale; });

  // Gestes : glisser à l'horizontale tourne ; sur téléphone, le glissé vertical continue de faire défiler la page
  let prise = null, ecart = 0; const doigts = new Map();
  toile.setAttribute('aria-hidden', 'true');
  const distance = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
  toile.addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') doigts.set(ev.pointerId, ev); if (doigts.size === 2) { ecart = distance(); if (prise) prise.total = 99; } if (prise) return; prise = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, total: 0 }; toile.setPointerCapture(ev.pointerId); });
  toile.addEventListener('pointermove', ev => {
    if (doigts.has(ev.pointerId)) doigts.set(ev.pointerId, ev);
    if (doigts.size === 2) { const d = distance(), [a, b] = [...doigts.values()]; if (ecart) zoomer(d / ecart, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); ecart = d; if (prise?.id === ev.pointerId) { prise.x = ev.clientX; prise.y = ev.clientY; } return; }
    if (prise?.id !== ev.pointerId) return; const dx = ev.clientX - prise.x, dy = ev.clientY - prise.y; prise.x = ev.clientX; prise.y = ev.clientY; prise.total += Math.abs(dx) + Math.abs(dy);
    but.a -= dx * .006; if (ev.pointerType !== 'touch') but.h = Math.min(1.5, Math.max(.45, but.h + dy * .005)); dessiner();
  });
  toile.addEventListener('pointercancel', ev => { doigts.delete(ev.pointerId); prise = null; });
  toile.addEventListener('pointerup', ev => {
    doigts.delete(ev.pointerId);
    if (prise?.id !== ev.pointerId) return; const clic = prise.total < 6; prise = null; if (!clic) return;
    const r = toile.getBoundingClientRect(), rayon = new T.Raycaster(); rayon.setFromCamera(new T.Vector2((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), camera);
    const p = rayon.intersectObjects(sols)[0]?.object.userData.piece; const id = p?.aile || (p?.nom && p.id); choisir(id && id !== choix ? id : '');
  });
  zone.addEventListener('click', ev => {
    const c = ev.target.closest('button'); if (!c) return;
    if (c.dataset.ambiance) ambiance(c.dataset.ambiance);
    if ('piece' in c.dataset) choisir(c.dataset.piece);
    const g = c.dataset.geste; if (!g) return;
    if (g === 'plus' || g === 'moins') zoomer(g === 'plus' ? 1.25 : .8);
    if (g === 'gauche') but.a -= Math.PI / 6; if (g === 'droite') but.a += Math.PI / 6;
    if (g === 'dessus') { const haut = but.h > 1.3; but.h = haut ? .82 : 1.5; but.a = haut ? angle() : L > H * 1.1 ? -Math.PI / 2 : 0; } dessiner();
  });

  const taille = () => { L = scene3d.clientWidth; H = scene3d.clientHeight; if (!L || !H) return; rendu.setSize(L, H, false); camera.aspect = L / H; camera.updateProjectionMatrix(); cadrer(); dessiner(); };
  scene3d.prepend(toile); taille(); scene3d.dataset.zoom = 1; Object.assign(but, { a: angle(), h: .82 }); Object.assign(vue, but);
  if (!calme) { vue.a -= .5; vue.d *= 1.18; }
  ambiance('reception'); zone.classList.add('pret'); new ResizeObserver(taille).observe(scene3d);
}
