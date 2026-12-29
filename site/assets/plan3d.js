// Plan 3D de l'espace (page « Louer l'espace »). Chargé seulement quand on approche du plan.
// La disposition vient de data/plan.json ; aucune cote n'est écrite ici.
const base3d = new URL('sols/', document.currentScript?.src || location.href).href;
window.plan3D = zone => {
  const scene3d = zone.querySelector('.plan-vue'), plan = JSON.parse(zone.querySelector('.plan-donnees').textContent);
  const T = THREE, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const C = { papier: '#ECEDE7', blanc: '#F8F9F5', foret: '#1F473E', nuit: '#143029', orange: '#F38F1E', menthe: '#3DDC97', bois: '#C98B52', siege: '#D9D2C3', rideau: '#6E1E2B', mer: '#2F86B5' };
  const MUR = 1.35, EP = .2, pieces = plan.pieces, X = Math.max(...pieces.map(p => p.x + p.l)), Z = Math.max(...pieces.map(p => p.z + p.p));
  // Accueil : l'immeuble posé sur le boulevard, avec le parking et le métro. Directions d'après la carte (data/acces.json) : la mer à l'est (z négatif), le parking au sud, côté mer (x positif, z négatif), le métro au nord-ouest, côté Sefar. Distances resserrées.
  // SEUL : « ne montre pas le parking et métro, focus sur l'espace » (Amine, 27 déc. 2026, 23 h 34 UTC) : bloc « Notre espace », sans parking, ni métro, ni trajets, vue plus proche.
  const SEUL = 'seul' in zone.dataset, QUARTIER = 'quartier' in zone.dataset, SOL = -4.6, LIEUX = QUARTIER ? { parking: { x: 16.4, z: -16.8, l: 8, p: 7.4, y: -1.2 }, metro: { x: -9.4, z: 14.2, l: 3.4, p: 5.4, y: -1.9 } } : {}, MER = QUARTIER ? { y: -5.1, z: -7.2 } : { y: -.95, z: 0 };

  const rendu = new T.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap; rendu.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 260);
  scene.add(new T.HemisphereLight('#ffffff', '#c9b79c', 2.1));
  const soleil = new T.DirectionalLight('#fff1d8', 2.6);
  soleil.position.set(X / 2 - 11, 20, Z / 2 - 14); soleil.target.position.set(X / 2, 0, Z / 2); soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048); Object.assign(soleil.shadow.camera, QUARTIER ? { left: -27, right: 27, top: 30, bottom: -27, near: 1, far: 80 } : { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03;
  scene.add(soleil, soleil.target);

  // Un « lot » dessine toutes les formes semblables en une seule fois : fluide même sur téléphone
  const FORMES = { boite: new T.BoxGeometry(1, 1, 1), rond: new T.CylinderGeometry(.5, .5, 1, 20), boule: new T.SphereGeometry(.5, 16, 12) };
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

  // Sols : les vrais carreaux de chaque salle, redressés depuis les photos du lieu (scripts/sols.py). Valeur = côté du motif, en mètres, un peu agrandi pour rester lisible de loin.
  // Cafétéria et sanitaires : carrelage clair neutre, aucune photo de leur sol pour l'instant.
  const MOTIFS = { gris: ['emir', .84], rouge: ['rouge', .84], bleu: ['casbah', .42], moquette: ['moquette', 1.4] };
  const carreau = p => {
    const [nom, cote] = MOTIFS[p.sol] || ['', .6], c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.fillStyle = { gris: '#A79F92', rouge: '#8E6A62', bleu: '#8C7358', moquette: '#8F8A86' }[p.sol] || '#E9E6DE'; g.fillRect(0, 0, 64, 64); if (!nom) { g.strokeStyle = '#D2CDC2'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = rendu.capabilities.getMaxAnisotropy(); t.repeat.set(p.l / cote, p.p / cote); t.offset.set(p.x / cote % 1, -(p.z + p.p) / cote % 1);
    if (nom) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { t.dispose(); t.image = im; t.needsUpdate = true; dessiner(); }; im.src = `${base3d}${nom}.webp`; }
    return t;
  };
  const sols = pieces.map(p => {
    const m = new T.Mesh(new T.PlaneGeometry(p.l, p.p), new T.MeshLambertMaterial({ map: carreau(p) }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x + p.l / 2, .01, p.z + p.p / 2); m.receiveShadow = true; m.userData.piece = p; scene.add(m); return m;
  });

  // Salles choisies dans le formulaire de location : leur sol passe à l'orange
  const teinter = () => { let l = []; try { l = JSON.parse(zone.dataset.choisies || '[]') } catch {} for (const m of sols) { const p = m.userData.piece, nom = p.nom || pieces.find(q => q.id === p.aile)?.nom, o = l[0] === '*' || (nom && l.includes(nom)); m.material.color.set(o ? C.orange : '#ffffff'); m.material.emissive.set(o ? '#7a3f00' : '#000000'); } };
  // Une salle ajoutée ou retirée, même hors du plan, arrête le défilement ; le formulaire renvoie aussi « choix » sans changement
  let choisies = zone.dataset.choisies || '[]';
  teinter(); zone.addEventListener('choix', () => { const l = zone.dataset.choisies || '[]'; if (l !== choisies) { choisies = l; finTour(); } teinter(); dessiner(); });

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
  bati.pose('boite', C.mer, X / 2 + (QUARTIER ? .4 : 0), MER.y - .15, MER.z - 7, QUARTIER ? 39 : X + 9, .3, 9.6);
  // Les bateaux naviguent sans cesse, chacun sur sa ligne ; aux bords de la mer ils s'effacent en rapetissant. Aucun logo de compagnie.
  const toujours = [], bateau = (z, v, x0, dessin) => {
    const l = lot(); dessin((c, x, y, z, a, b, d) => l.pose('boite', c, x, y, z, a, b, d), (c, x, y, z, a, b, d) => l.pose('rond', c, x, y, z, a, b, d));
    const g = l.groupe(), long = QUARTIER ? 16.4 : X + 8; g.children.forEach(m => m.castShadow = false); g.position.z = z + MER.z; g.rotation.y = v < 0 ? Math.PI : 0; scene.add(g);
    const f = t => { const u = ((x0 + v * t) % long + long) % long, k = Math.min(1, u / 1.6, (long - u) / 1.6); g.position.x = u - 4; g.position.y = MER.y + Math.sin(t * 1.1 + x0) * .025; g.rotation.z = Math.sin(t * .8 + x0) * .012; g.scale.setScalar(Math.max(.001, k)); }; toujours.push(f); f(0);
  };
  bateau(-9.9, .34, 9, (b, r) => { b(C.blanc, 0, .3, 0, 4.4, .6, 1.1); b(C.blanc, 2.35, .36, 0, .5, .48, .7); b(C.foret, 0, .1, 0, 4.42, .16, 1.12); b(C.papier, -.1, .78, 0, 3.5, .36, .9); b('#2F5D77', -.1, .8, 0, 3.52, .12, .92); b(C.blanc, .3, 1.1, 0, 2.2, .3, .75); b('#2F5D77', 1.1, 1.12, 0, .64, .12, .77); r(C.orange, -.6, 1.5, 0, .4, .6, .4); r(C.nuit, -.6, 1.82, 0, .42, .08, .42); }); // ferry
  bateau(-7.6, -.24, 17, (b, r) => { b(C.nuit, 0, .26, 0, 4.2, .56, .95); b('#8C3B2E', 0, .05, 0, 4.22, .14, .97); [[-.9, C.orange], [-.3, '#2F5D77'], [.3, C.menthe], [.9, '#C4566B'], [1.5, '#E8C547']].forEach(([x, c], i) => { b(c, x, .7, 0, .54, .32, .8); if (i % 2) b(i > 2 ? C.orange : C.blanc, x, 1.02, 0, .54, .3, .8); }); b(C.papier, -1.65, .95, 0, .6, .85, .8); b(C.nuit, -1.62, 1.2, 0, .62, .14, .82); }); // cargo
  for (const [z, v, x0, c] of [[-5.3, .16, 5, C.orange], [-4.5, -.13, 15, C.menthe], [-5.9, .19, 19, C.blanc]]) bateau(z, v, x0, (b, r) => { b(C.bois, 0, .16, 0, 1, .22, .42); b(c, 0, .28, 0, 1.06, .07, .46); b(C.bois, .58, .22, 0, .2, .18, .24); r('#2F5D77', -.15, .5, 0, .2, .38, .2); b('#D69A6C', -.15, .77, 0, .16, .16, .16); }); // barques
  // Cheminées et plantes, visibles sur les photos
  for (const c of plan.cheminees) { const bloc = (d, y, h, l, e, t) => c.sens === 'z' ? bati.pose('boite', t, c.x + c.vers * d, y, c.z, e, h, l) : bati.pose('boite', t, c.x, y, c.z + c.vers * d, l, h, e); bloc(.3, .55, 1.1, 1.5, .38, c.couleur); bloc(.47, .42, .75, .85, .08, C.nuit); }
  const plante = (x, z) => { bati.pose('rond', '#7A4438', x, .2, z, .34, .4, .34); for (const [i, j, h] of [[0, 0, .85], [.16, .1, .65], [-.14, .12, .7], [.02, -.17, .6]]) bati.pose('boule', '#3E7D4F', x + i, h, z + j, .34, .5, .34); };
  for (const p of pieces) if (p.nom) plante(p.x + p.l - .45, p.z + p.p - .45);
  // Le quartier de l'accueil : étages, boulevard, parking sous sa terrasse, bouche de métro, trajets à pied. Tout est indicatif sauf les noms et les directions.
  // « abords » : parking, métro et trajets, masqués pendant le hackathon qui ne montre que l'espace (Amine, 27 déc. 2026)
  const TRAJETS = [], abords = lot(); let acces = null;
  if (QUARTIER) {
    let pose = bati.pose; const sol = (c, x1, x2, z1, z2, y = 0, h = .1) => pose('boite', c, (x1 + x2) / 2, SOL + y - h / 2, (z1 + z2) / 2, x2 - x1, h, z2 - z1);
    sol('#DDD6C8', -11, 28.2, -9.2, 27.4, 0, .5); sol('#6B7772', -11, 28.2, -6.6, -3.2, .02, .02); sol('#6B7772', -5.6, -3.4, -3.2, 27.4, .02, .02); // boulevard et rue
    for (let x = -10.4; x < 28; x += 1.5) sol(C.papier, x, x + .8, -4.96, -4.84, .03, .01); for (let z = -1.6; z < 27; z += 1.5) sol(C.papier, -4.56, -4.44, z, z + .8, .03, .01);
    for (const [x1, x2, z1, z2] of [[-5.5, -3.5, -2.9, -1.3], [-5.5, -3.5, 18.1, 19.7], [17.6, 19, -6.5, -3.3]]) for (let k = 0; k < 6; k++) x2 - x1 > 1.6 ? sol(C.blanc, x1 + .1 + k * .34, x1 + .28 + k * .34, z1, z2, .035, .01) : sol(C.blanc, x1, x2, z1 + .15 + k * .54, z1 + .43 + k * .54, .035, .01);
    // Les étages du dessous, simplifiés
    for (const p of pieces) pose('boite', '#EFEBE0', p.x + p.l / 2, (SOL - .63) / 2, p.z + p.p / 2, p.l + .2, -SOL - .63, p.p + .2);
    const baies = (n, x, z, dx, dz) => { for (let i = 0; i < n; i++) for (const y of [-1.35, -2.35, -3.35]) pose('boite', y < -3 ? C.nuit : '#7FA9BC', x + dx * i, y, z + dz * i, dx ? .62 : .08, .62, dz ? .62 : .08); };
    baies(11, 2, -.12, 1.4, 0); baies(6, 1.18, 14, 0, 2.1); baies(4, 1.18, .9, 0, 1.4); baies(5, 2, 25.92, 1.3, 0); baies(3, 16.51, 1, 0, 2);
    pose('boite', C.orange, 14.9, SOL + .75, -.16, 1, 1.5, .12); // l'entrée, sur le boulevard
    // Immeubles voisins, volontairement neutres
    for (const [x1, x2, z1, z2, h, c] of [[17.8, 27.6, .2, 9.4, 3.1, '#E9E3D5'], [17.8, 27.6, 11.4, 25.6, 2.5, '#E3DCCB'], [-10.8, -6.4, .8, 12, 1.7, '#E9E3D5'], [-10.8, -6.4, 21.4, 27, 1.7, '#E3DCCB']]) {
      pose('boite', c, (x1 + x2) / 2, SOL + h / 2, (z1 + z2) / 2, x2 - x1, h, z2 - z1); pose('boite', '#D8D1C1', (x1 + x2) / 2, SOL + h, (z1 + z2) / 2, x2 - x1 + .2, .12, z2 - z1 + .2);
      for (let y = .7; y < h - .3; y += .9) { for (let z = z1 + .8; z < z2 - .4; z += 1.2) for (const x of [x1, x2]) pose('boite', '#9DB9C4', x, SOL + y, z, .06, .5, .5); for (let x = x1 + .8; x < x2 - .4; x += 1.2) pose('boite', '#9DB9C4', x, SOL + y, z2, .5, .5, .06); }
    }
    const palmier = (x, z) => { pose('rond', '#9A7448', x, SOL + .75, z, .13, 1.5, .13); for (let i = 0; i < 6; i++) pose('boule', '#3E7D4F', x + Math.cos(i * 1.05) * .34, SOL + 1.52, z + Math.sin(i * 1.05) * .34, .62, .2, .3, -i * 1.05); };
    for (let x = -9; x < 28; x += 3) if (x !== 18) palmier(x, -7.6); for (let z = 1; z < 26; z += 4) palmier(-2.7, z);
    const auto = (x, z, c, tour = 0) => { const s = Math.sin(tour), k = Math.cos(tour); pose('boite', c, x, SOL + .27, z, 1.25, .28, .62, tour); pose('boite', '#CFE3EA', x, SOL + .5, z, .7, .2, .54, tour); pose('boite', c, x, SOL + .61, z, .66, .05, .54, tour); for (const i of [-.4, .4]) for (const j of [-.28, .28]) pose('boule', C.nuit, x + i * k + j * s, SOL + .15, z - i * s + j * k, .25, .25, .25); };
    pose = abords.pose;
    sol('#E9E1D0', 15.4, 25.6, -17.6, -9, .02, .9); // quai du parking, côté mer
    { // Parking : des places, et la terrasse du café au-dessus d'une partie
      const { x, z, l, p } = LIEUX.parking; sol('#59645F', x, x + l, z, z + p - 2, .04, .04); for (let i = 0; i <= 5; i++) for (const d of [z + .1, z + 3.3]) sol(C.blanc, x + .25 + i * 1.5, x + .31 + i * 1.5, d, d + 1.8, .05, .01);
      [C.orange, '#F8F9F5', '#2F5D77', '#C4566B', C.menthe].forEach((c, i) => auto(x + 1.03 + i * 1.5, z + 4.2, c, Math.PI / 2)); ['#E8C547', '#8ED0E4', null, '#4B5A63', '#F8F9F5'].forEach((c, i) => c && auto(x + 1.03 + i * 1.5, z + 1, c, Math.PI / 2));
      const ty = SOL + 1.75; pose('boite', C.papier, x + l / 2, ty, z + 1, l, .16, 2.4); for (let i = 0; i < 4; i++) for (const d of [.05, 2]) pose('boite', C.papier, x + .2 + i * (l - .4) / 3, SOL + .85, z + d, .16, 1.7, .16);
      for (let i = 0; i < 3; i++) { const tx = x + 1.4 + i * 2.6; pose('rond', C.nuit, tx, ty + .55, z + 1, .05, 1, .05); pose('rond', i % 2 ? C.papier : C.orange, tx, ty + 1.05, z + 1, 1.5, .08, 1.5); pose('rond', C.blanc, tx, ty + .42, z + 1, .7, .05, .7); }
      pose('boite', C.nuit, x - .3, SOL + 1.35, z + p - 2.1, .1, 2.7, .1); pose('boite', '#2463A8', x - .3, SOL + 2.75, z + p - 2.1, 1.1, 1.1, .16);
    }
    { // Métro : l'escalier qui descend, son garde-corps et son panneau
      const { x, z, l, p } = LIEUX.metro, cx = x + l / 2; sol('#E9E6DE', x, x + l, z, z + p, .05, .05); sol(C.nuit, cx - .8, cx + .8, z + 1, z + 4.4, .06, .02); for (let i = 0; i < 7; i++) sol(i % 2 ? '#8A948F' : '#A9B2AD', cx - .75, cx + .75, z + 4.4 - (i + 1) * .38, z + 4.4 - i * .38, .1 - i * .005, .03);
      for (const d of [-.88, .88]) { pose('boite', C.foret, cx + d, SOL + .62, z + 2.7, .08, .08, 3.5); for (let i = 0; i < 6; i++) pose('boite', C.foret, cx + d, SOL + .33, z + 1 + i * .68, .06, .6, .06); } pose('boite', C.foret, cx, SOL + .5, z + .98, 1.8, .85, .08);
      pose('boite', C.nuit, x + .35, SOL + 1.2, z + 4.8, .1, 2.4, .1); pose('boite', '#1E5FA8', x + .35, SOL + 2.55, z + 4.8, 1.1, 1.1, .16);
    }
    // Les deux trajets à pied, en pointillés orange
    const M = LIEUX.metro, K = LIEUX.parking, porteX = 14.9;
    TRAJETS.push([[M.x + 1.7, M.z + 4.7], [-1.4, M.z + 4.7], [-1.4, -1.7], [porteX, -1.7], [porteX, -.5]], [[K.x + 5.2, K.z + 2.8], [18.3, K.z + 2.8], [18.3, -6.9], [18.3, -2], [porteX, -2], [porteX, -.5]]);
    TRAJETS.forEach(t => { for (let i = 1; i < t.length; i++) { const [a, b] = t[i - 1], [c, d] = t[i], n = Math.hypot(c - a, d - b); for (let k = .2; k < n; k += .62) pose('rond', C.orange, a + (c - a) * k / n, SOL + .07, b + (d - b) * k / n, .26, .05, .26); } });
    scene.add(acces = abords.groupe());
    // Quelques voitures sur le boulevard
    [[-5.75, 1.5, 4, '#F8F9F5'], [-5.75, 1.5, 24, C.orange], [-4.05, -1.3, 12, '#2F5D77'], [-4.05, -1.3, 31, '#E8C547']].forEach(([z, v, x0, c]) => {
      const l = lot(); l.pose('boite', c, 0, .27, 0, 1.25, .28, .62); l.pose('boite', '#CFE3EA', 0, .5, 0, .7, .2, .54); l.pose('boite', c, 0, .61, 0, .66, .05, .54); for (const i of [-.4, .4]) for (const j of [-.28, .28]) l.pose('boule', C.nuit, i, .15, j, .25, .25, .25);
      const g = l.groupe(); g.children.forEach(m => m.castShadow = false); g.position.set(0, SOL, z); g.rotation.y = v < 0 ? Math.PI : 0; scene.add(g); const f = t => { const u = ((x0 + v * t) % 38 + 38) % 38, k = Math.max(.01, Math.min(1, u, 38 - u)); g.position.x = u - 10.4; g.scale.setScalar(k); }; f(0); toujours.push(f);
    });
  }
  scene.add(bati.groupe());
  // Lettres des panneaux, dessinées en pixels
  if (QUARTIER) for (const [lettre, x, z, y, fond] of [['P', LIEUX.parking.x - .3, LIEUX.parking.z + LIEUX.parking.p - 2.1, 2.75, '#2463A8'], ['M', LIEUX.metro.x + .35, LIEUX.metro.z + 4.8, 2.55, '#1E5FA8']]) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = '700 50px sans-serif'; g.textAlign = 'center'; g.fillText(lettre, 32, 50);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(FORMES.boite, new T.MeshLambertMaterial({ map: t })); m.scale.set(1.5, 1.5, 1.5); m.position.set(x, SOL + y + .4, z); acces.add(m);
  }

  // Tableaux en pixel art, dessinés ici sur 24 x 24. Pour accrocher une vraie œuvre (avec l'accord écrit de l'artiste) :
  // remplacer l'une des trois dernières entrées par { image: 'fichier.webp' }, déposé dans assets/sols/.
  const CADRES = [
    r => { r('#143029', 0, 0, 24, 24); r('#3DDC97', 6, 7, 12, 9); r('#143029', 8, 10, 3, 3); r('#143029', 13, 10, 3, 3); r('#F8F9F5', 9, 10, 1, 1); r('#F8F9F5', 14, 10, 1, 1); r('#F38F1E', 11, 3, 2, 4); r('#F38F1E', 10, 2, 4, 2); r('#1F8F68', 8, 14, 8, 1); r('#3DDC97', 9, 17, 6, 5); r('#F38F1E', 11, 18, 2, 2); r('#3DDC97', 4, 10, 1, 4); r('#3DDC97', 19, 10, 1, 4); }, // robot
    r => { r('#F3E3C3', 0, 0, 24, 24); r('#1F473E', 7, 7, 10, 10); r('#3DDC97', 9, 9, 6, 6); r('#F38F1E', 11, 11, 2, 2); for (let i = 8; i < 17; i += 3) { r('#C98B52', i, 2, 1, 5); r('#C98B52', i, 17, 1, 5); r('#C98B52', 2, i, 5, 1); r('#C98B52', 17, i, 5, 1); r('#1F473E', i, 2, 2, 1); r('#1F473E', 2, i, 1, 2); r('#1F473E', 21, i, 1, 2); r('#1F473E', i, 21, 2, 1); } }, // processeur
    (r, l) => { r('#2F5D77', 0, 0, 24, 24); const A = [[4, 6], [4, 12], [4, 18]], B = [[12, 4], [12, 9], [12, 14], [12, 19]], D = [[20, 8], [20, 15]]; for (const a of A) for (const b of B) l('#6FA3BC', ...a, ...b); for (const b of B) for (const d of D) l('#6FA3BC', ...b, ...d); for (const [x, y] of A) r('#3DDC97', x - 1, y - 1, 3, 3); for (const [x, y] of B) r('#F8F9F5', x - 1, y - 1, 3, 3); for (const [x, y] of D) r('#F38F1E', x - 1, y - 1, 3, 3); }, // réseau de neurones
    r => { r('#1B2A28', 0, 0, 24, 24); r('#F38F1E', 2, 2, 2, 2); r('#E8C547', 5, 2, 2, 2); r('#3DDC97', 8, 2, 2, 2); [[2, 5, '#F38F1E', 8], [4, 8, '#3DDC97', 6], [4, 6, '#F8F9F5', 11], [6, 9, '#6FC4E8', 5], [6, 5, '#3DDC97', 12], [4, 3, '#F8F9F5', 8], [2, 2, '#F38F1E', 5]].forEach(([x, w, c, s], i) => { r(c, x, 7 + i * 2, w, 1); r('#8FA39C', x + w + 1, 7 + i * 2, s - 4 > 0 ? s - 4 : 1, 1); }); r('#3DDC97', 5, 19, 2, 1); }, // code
    r => { r('#143029', 0, 0, 24, 24); for (const [x, y] of [[3, 4], [19, 3], [5, 15], [20, 12], [17, 19], [2, 20]]) r('#F8F9F5', x, y, 1, 1); r('#F8F9F5', 10, 5, 4, 11); r('#F38F1E', 11, 3, 2, 2); r('#F38F1E', 10, 4, 4, 1); r('#2F86B5', 11, 7, 2, 2); r('#F38F1E', 8, 12, 2, 5); r('#F38F1E', 14, 12, 2, 5); r('#E8C547', 10, 17, 4, 2); r('#F38F1E', 11, 19, 2, 2); }, // fusée
    r => { r('#8ED0E4', 0, 0, 24, 24); r('#E8C547', 0, 19, 24, 5); r('#E2B06B', 4, 3, 4, 8); r('#E2B06B', 16, 3, 4, 8); r('#F3E3C3', 5, 5, 2, 5); r('#F3E3C3', 17, 5, 2, 5); r('#E2B06B', 6, 9, 12, 8); r('#F3E3C3', 8, 13, 8, 4); r('#143029', 8, 11, 2, 2); r('#3DDC97', 14, 11, 2, 2); r('#143029', 11, 14, 2, 1); r('#8FA39C', 15, 9, 3, 1); r('#8FA39C', 17, 10, 1, 4); r('#C98B52', 9, 17, 6, 4); r('#3DDC97', 11, 18, 2, 2); }, // fennec robot
    r => { r('#F38F1E', 0, 0, 24, 24); r('#F8F9F5', 8, 4, 8, 9); r('#F8F9F5', 7, 5, 10, 6); r('#F8F9F5', 9, 13, 6, 2); r('#1F473E', 9, 16, 6, 1); r('#1F473E', 9, 18, 6, 1); r('#1F473E', 10, 20, 4, 1); r('#F38F1E', 11, 8, 2, 5); r('#F38F1E', 9, 8, 6, 1); for (const [x, y] of [[3, 7], [20, 7], [4, 2], [19, 2], [4, 13], [19, 13]]) r('#F8F9F5', x, y, 1, 1); }, // idée
    r => { r('#F6C987', 0, 0, 24, 12); r('#F38F1E', 10, 5, 6, 7); r('#F38F1E', 9, 7, 8, 5); r('#2F86B5', 0, 12, 24, 12); r('#F6C987', 9, 13, 8, 1); r('#F6C987', 11, 15, 5, 1); r('#F6C987', 10, 18, 4, 1); r('#F8F9F5', 3, 12, 6, 2); r('#F8F9F5', 5, 8, 1, 4); r('#F8F9F5', 6, 9, 2, 3); }, // la baie
    r => { r('#1F473E', 0, 0, 24, 24); for (let i = 0; i < 12; i++) { r('#3DDC97', 11 - i, i, 2 * i + 2, 1); r('#3DDC97', 11 - i, 23 - i, 2 * i + 2, 1); } for (let i = 0; i < 8; i++) { r('#F8F9F5', 11 - i, 4 + i, 2 * i + 2, 1); r('#F8F9F5', 11 - i, 19 - i, 2 * i + 2, 1); } r('#F38F1E', 9, 9, 6, 6); r('#1F473E', 11, 11, 2, 2); }, // zellige
    r => { r('#6E1E2B', 0, 0, 24, 24); r('#F3E3C3', 3, 13, 5, 9); r('#F8F9F5', 8, 8, 6, 14); r('#F3E3C3', 14, 11, 6, 11); r('#E8C547', 10, 4, 2, 4); r('#143029', 10, 17, 2, 5); r('#143029', 5, 15, 1, 2); r('#143029', 10, 11, 2, 2); r('#143029', 16, 13, 1, 2); r('#143029', 18, 13, 1, 2); r('#3DDC97', 16, 18, 3, 1); }, // maisons blanches
  ];
  const planche = (cl, cn) => { const c = document.createElement('canvas'); c.width = cl; c.height = cn; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace; return [g, t]; };
  const [gc, texCadres] = planche(CADRES.length * 28, 28); texCadres.anisotropy = 4;
  CADRES.forEach((d, i) => {
    const x0 = i * 28; gc.fillStyle = C.nuit; gc.fillRect(x0, 0, 28, 28); gc.fillStyle = C.bois; gc.fillRect(x0 + 1, 1, 26, 26);
    if (d.image) { const im = new Image(); im.onload = () => { gc.drawImage(im, x0 + 2, 2, 24, 24); texCadres.needsUpdate = true; dessiner(); }; im.src = base3d + d.image; return; }
    const r = (co, x, y, w, h) => { gc.fillStyle = co; gc.fillRect(x0 + 2 + x, 2 + y, w, h); };
    d(r, (co, x1, y1, x2, y2) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let k = 0; k <= n; k++) r(co, Math.round(x1 + (x2 - x1) * k / n), Math.round(y1 + (y2 - y1) * k / n), 1, 1); });
  });
  // Une liste de cadres [x, z, côté regardé, motif] devient une seule forme
  const matCadres = new T.MeshLambertMaterial({ map: texCadres });
  const accrocher = (liste, cote = .86, y = .72) => {
    const po = [], uv = [], no = [], id = [], n = CADRES.length;
    liste.forEach(([x, z, [nx, nz], i], k) => {
      const m = cote / 2, dx = nz * m, dz = -nx * m; po.push(x - dx, y - m, z - dz, x + dx, y - m, z + dz, x + dx, y + m, z + dz, x - dx, y + m, z - dz);
      for (let j = 0; j < 4; j++) no.push(nx, 0, nz); uv.push(i % n / n, 0, (i % n + 1) / n, 0, (i % n + 1) / n, 1, i % n / n, 1); const b = k * 4; id.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(po, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(id);
    return new T.Mesh(g, matCadres);
  };
  { // Sur les quatre murs de chaque salle et du hall, là où il n'y a ni ouverture ni cheminée
    const liste = []; let i = 0;
    for (const p of pieces) if (p.nom || p.disposition === 'hall') for (const [s, v, nx, nz] of [['z', p.x + p.l, -1, 0], ['x', p.z, 0, 1], ['z', p.x, 1, 0], ['x', p.z + p.p, 0, -1]]) {
      const long = s === 'x' ? p.l : p.p, a = s === 'x' ? p.x : p.z, gene = [...plan.ouvertures, ...plan.cheminees.map(c => ({ ...c, sens: c.sens, l: 1.6 }))].filter(o => o.sens === s && Math.abs((s === 'x' ? o.z : o.x) - v) < .06).map(o => [s === 'x' ? o.x : o.z, o.l / 2 + (o.rideau === false || o.type !== 'fenetre' ? .5 : .85)]);
      let dernier = -9; for (let d = .75; d <= long - .7; d += .1) { const m = a + d; if (d - dernier < 1.45 || gene.some(([c, e]) => Math.abs(c - m) < e)) continue; dernier = d; const e = EP / 2 + .03; liste.push(s === 'x' ? [m, v + nz * e, [nx, nz], i++] : [v + nx * e, m, [nx, nz], i++]); }
    }
    scene.add(accrocher(liste));
  }

  // Ascenseur sur le palier, face à l'entrée. L'entrée est celle du plan, en face de la porte de Zighoud ; la place de l'ascenseur est indicative.
  const PALIER = pieces.find(p => p.id === 'palier'), ASC = { x: 14.89, z: PALIER.z + PALIER.p + .85, bas: -4.4, haut: 2.9, y: 0 }, cabine = new T.Group();
  {
    const cage = lot(), k = .78; for (const i of [-1, 1]) for (const j of [-1, 1]) cage.pose('boite', C.nuit, ASC.x + i * k, .1, ASC.z + j * k, .08, 10, .08);
    for (const y of [5, 2.1, -1.4, -4.85]) { for (const i of [-1, 1]) { cage.pose('boite', C.nuit, ASC.x + i * k, y, ASC.z, .09, .09, 1.6); cage.pose('boite', C.nuit, ASC.x, y, ASC.z + i * k, 1.6, .09, .09); } } cage.pose('boite', C.orange, ASC.x, 5.12, ASC.z, 1.7, .1, 1.7);
    scene.add(cage.groupe());
    const c = lot(); c.pose('boite', C.orange, 0, -.04, 0, 1.4, .1, 1.4); c.pose('boite', C.papier, 0, .45, .66, 1.36, .9, .05); for (const i of [-1, 1]) { c.pose('boite', C.orange, i * .67, .9, 0, .05, .05, 1.36); c.pose('boite', C.nuit, i * .67, .95, .66, .06, 1.9, .06); } c.pose('boite', C.papier, 0, 1.92, 0, 1.4, .06, 1.4);
    const g = c.groupe(); g.children.forEach(m => m.castShadow = false); cabine.add(g); const v = new T.Mesh(FORMES.boite, verre); v.scale.set(1.5, 9.9, .02); v.position.set(ASC.x, .1, ASC.z + .8); scene.add(v); cabine.position.set(ASC.x, 0, ASC.z); scene.add(cabine);
  }

  // Personnages en pixel art : 16 x 24 points, tous sur une planche, dessinés en une seule fois.
  // Poses : 0 debout, 1-2 marche, 3 de dos, 4-5 marche de dos, 6-7-8 de côté, 9 assis, 10 assis de dos, 11 parle, 12 présente, 13 assis de côté
  const PEAUX = ['#F0C49C', '#D69A6C', '#A8693F'], POSES = 14;
  const ALLURES = [ // peau, cheveux, coiffure, haut, bas, détail
    [0, '#3A2A22', 'court', C.foret, '#2B3440', ''], [1, '#1E1714', 'long', C.orange, '#2B3440', ''], [1, '#EFE6D2', 'voile', '#2F5D77', '#1F2F3A', ''], [2, '#17110E', 'boucles', C.menthe, '#3B4A57', 'lunettes'],
    [0, '#6B4226', 'chignon', '#E8C547', C.nuit, ''], [1, '#2A1D17', 'court', '#F8F9F5', '#5A4632', 'cravate'], [1, '#C4566B', 'voile', C.papier, '#6E1E2B', ''], [2, '#1B1411', 'court', '#C4566B', '#2B3440', 'badge'],
    [0, '#B9B4AA', 'court', '#4B5A63', '#2B3440', 'lunettes'], [1, C.foret, 'voile', C.orange, '#2B3440', 'badge'], [2, '#1B1411', 'chignon', '#8ED0E4', '#3B4A57', ''],
    [1, '#1B1411', 'boucles', '#F8F9F5', '#1E8A4C', 'maillot'], // l'entrepreneur en maillot vert et blanc, sans logo
    // Mannequins du défilé
    [1, '#1B1411', 'chignon', C.orange, '#B8641A', 'robe'], [2, '#17110E', 'long', '#F8F9F5', '#D9D2C3', 'robe'], [0, '#6B4226', 'court', C.nuit, '#0D1F1B', 'manteau'], [1, C.menthe, 'voile', C.menthe, '#1F8F68', 'robe'], [2, '#1B1411', 'boucles', '#6E1E2B', '#4A121C', 'manteau'],
  ];
  const ORATEUR = 11, TENUES = 5, MANNEQUINS = 10; // rangs dans ALLURES : la foule avant l'orateur, les tenues du défilé après
  const [gp, texGens] = planche(POSES * 16, ALLURES.length * 24); texGens.generateMipmaps = false; texGens.minFilter = T.NearestFilter;
  ALLURES.forEach(([ip, chev, coif, haut, bas, detail], j) => { for (let k = 0; k < POSES; k++) {
    const peau = PEAUX[ip], dos = [3, 4, 5, 10].includes(k), cote = [6, 7, 8, 13].includes(k), assis = [9, 10, 13].includes(k), pas = k === 1 || k === 4 ? 1 : k === 2 || k === 5 ? 2 : 0, dy = pas || k === 7 || k === 8 ? 1 : 0;
    const r = (co, x, y, w, h) => { gp.fillStyle = co; gp.fillRect(k * 16 + x, j * 24 + y, w, h); }, y0 = (assis ? 3 : 0) - dy + 2;
    r('rgba(20,48,41,.3)', 3, 22, 10, 2);
    // jambes
    if (assis) { r(bas, 4, 17, 8, 3); if (cote) { r(bas, 10, 17, 3, 4); r('#2B2220', 10, 21, 4, 1); } else if (!dos) { r(bas, 4, 19, 3, 3); r(bas, 9, 19, 3, 3); r('#2B2220', 4, 21, 3, 1); r('#2B2220', 9, 21, 3, 1); } }
    else if (cote) { if (k === 7) { r(bas, 4, 17, 3, 4); r(bas, 9, 17, 3, 4); r('#2B2220', 3, 21, 4, 1); r('#2B2220', 9, 21, 4, 1); } else { r(bas, 6, 17, 4, 5); r('#2B2220', 6, 22, 5, 1); } }
    else { r(bas, 5, 17, 3, pas === 1 ? 3 : 5); r(bas, 9, 17, 3, pas === 2 ? 3 : 5); r('#2B2220', 5, pas === 1 ? 20 : 22, 3, 1); r('#2B2220', 9, pas === 2 ? 20 : 22, 3, 1); }
    // buste et bras
    r(haut, cote ? 5 : 4, y0 + 9, cote ? 6 : 8, 7);
    if (cote) { const av = k === 7 ? 2 : k === 8 ? -2 : assis ? 2 : 0; r(haut, 7, y0 + 10, 2, 3); r(peau, 7 + av, y0 + 13, 2, 2); }
    else { const leve = k === 11 || k === 12; r(haut, 3, y0 + 10, 1, 4); r(peau, 3, y0 + 14 - (pas === 1 ? 1 : 0), 1, 2); if (leve) { r(haut, 12, y0 + 9, 2, 2); r(peau, k === 12 ? 14 : 13, y0 + 6, 1 + (k === 12), 3); } else { r(haut, 12, y0 + 10, 1, 4); r(peau, 12, y0 + 14 - (pas === 2 ? 1 : 0), 1, 2); } }
    if (detail === 'robe') { const v = pas === 1 || k === 7 ? -1 : pas === 2 || k === 8 ? 1 : 0; r(haut, cote ? 5 : 4, 16, cote ? 6 : 8, 3); r(haut, (cote ? 4 : 3) + Math.min(v, 0), 19, (cote ? 8 : 10) + Math.abs(v), 3); r(bas, (cote ? 4 : 3) + Math.min(v, 0), 21, (cote ? 8 : 10) + Math.abs(v), 1); r(bas, cote ? 5 : 4, y0 + 13, cote ? 6 : 8, 1); }
    if (detail === 'manteau') { r(haut, cote ? 5 : 3, 15, cote ? 6 : 10, 5); if (!cote && !dos) { r('#F3E3C3', 7, y0 + 9, 2, 9); } r(C.orange, cote ? 6 : 4, y0 + 9, cote ? 4 : 8, 1); }
    if (detail === 'maillot') { r('#1E8A4C', cote ? 5 : 4, y0 + 9, cote ? 6 : 8, 1); r('#1E8A4C', cote ? 5 : 3, y0 + 13, cote ? 6 : 10, 1); if (dos) { r('#1E8A4C', 7, y0 + 10, 1, 3); r('#1E8A4C', 9, y0 + 10, 1, 3); } }
    if (!dos && !cote) { if (detail === 'cravate') r(C.orange, 7, y0 + 9, 2, 5); if (detail === 'badge') { r('#F8F9F5', 9, y0 + 11, 2, 2); r(C.foret, 10, y0 + 9, 1, 2); } }
    // tête
    r(peau, 4, y0 + 1, 8, 8); r(chev, 4, y0, 8, dos ? 7 : 3);
    if (coif === 'long') { r(chev, 3, y0 + 1, 2, 10); if (!cote) r(chev, 11, y0 + 1, 2, 10); if (dos) r(chev, 4, y0 + 6, 8, 5); }
    if (coif === 'voile') { r(chev, 3, y0 + 1, 2, 9); if (!cote) r(chev, 11, y0 + 1, 2, 9); r(chev, 4, y0 + 8, 8, 3); if (dos) r(chev, 3, y0, 10, 11); if (cote) r(chev, 3, y0, 5, 10); }
    if (coif === 'boucles') { r(chev, 3, y0, 10, 3); r(chev, 5, y0 - 1, 6, 1); r(chev, 3, y0 + 3, 1, 2); r(chev, 12, y0 + 3, 1, 2); }
    if (coif === 'chignon') { r(chev, 6, y0 - 2, 4, 2); }
    if (cote) { if (coif !== 'voile') r(chev, 4, y0, 3, 6); r('#2B2220', 10, y0 + 5, 1, 2); r(peau, 12, y0 + 6, 1, 1); if (detail === 'lunettes') r(C.nuit, 8, y0 + 5, 4, 1); }
    else if (!dos) { r('#2B2220', 6, y0 + 5, 1, 2); r('#2B2220', 9, y0 + 5, 1, 2); r(k === 11 || k === 12 ? '#8C3B2E' : '#B5654A', 7, y0 + 7, 2, 1); if (detail === 'lunettes') { r(C.nuit, 5, y0 + 4, 3, 1); r(C.nuit, 8, y0 + 4, 3, 1); r(C.nuit, 5, y0 + 7, 1, 0); } }
  } });
  const MAX = 170, geoGens = new T.PlaneGeometry(1, 1); geoGens.translate(0, .5 - 1.5 / 24, 0);
  const lieu = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3), dessin = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); lieu.setUsage(35048); dessin.setUsage(35048);
  geoGens.setAttribute('lieu', lieu); geoGens.setAttribute('dessin', dessin);
  const matGens = new T.ShaderMaterial({
    uniforms: { planche: { value: texGens }, droite: { value: new T.Vector3(1, 0, 0) }, haut: { value: new T.Vector3(0, 1, 0) } }, transparent: true,
    vertexShader: `attribute vec3 lieu, dessin; uniform vec3 droite, haut; varying vec2 vu;
      void main(){ vec2 c = vec2(dessin.z > 0. ? uv.x : 1. - uv.x, uv.y); vu = vec2((dessin.x + .01 + c.x * .98) / ${POSES}., 1. - (dessin.y + 1. - c.y * .998) / ${ALLURES.length}.);
      gl_Position = projectionMatrix * viewMatrix * vec4(lieu + droite * position.x * 1.03 + haut * position.y * 1.55, 1.); }`,
    fragmentShader: /*fr*/`uniform sampler2D planche; varying vec2 vu; void main(){ vec4 t = texture2D(planche, vu); if (t.a < .1) discard; gl_FragColor = t;
      #include <colorspace_fragment>
      }`,
  });
  const foule = new T.InstancedMesh(geoGens, matGens, MAX), unite = new T.Object3D(); for (let i = 0; i < MAX; i++) foule.setMatrixAt(i, unite.matrix); foule.frustumCulled = false; foule.count = 0; scene.add(foule);

  // Déplacements : on marche en ligne droite dans une pièce, et on change de pièce par les portes du plan
  let gens = [], obstacles = [], graine = 7; const hasard = () => (graine = graine * 16807 % 2147483647) / 2147483647;
  const dedans = (x, z) => pieces.find(p => x > p.x && x < p.x + p.l && z > p.z && z < p.z + p.p), marchable = p => p && (p.nom || p.aile || p.disposition === 'hall' || p.id.startsWith('passage') || p === PALIER);
  const portes = plan.ouvertures.filter(o => o.type !== 'fenetre').flatMap(o => { const k = o.l > 2 ? 0 : .42, s = o.sens === 'x', a = [o.x - (s ? 0 : .42), o.z - (s ? .42 : 0)], b = [o.x + (s ? 0 : .42), o.z + (s ? .42 : 0)], A = dedans(...a), B = dedans(...b); return marchable(A) && marchable(B) ? [{ de: A, vers: B, a, b }, { de: B, vers: A, a: b, b: a }] : []; });
  const degage = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(l / .15); for (let k = 1; k <= n; k++) { const x = x1 + (x2 - x1) * k / n, z = z1 + (z2 - z1) * k / n; if (obstacles.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return false; } return true; };
  const place = p => { for (let k = 0; k < 40; k++) { const x = p.x + .45 + hasard() * (p.l - .9), z = p.z + .45 + hasard() * (p.p - .9); if (!obstacles.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + .1) && !gens.some(g => g.but ? Math.hypot(g.but[0] - x, g.but[1] - z) < .55 : Math.hypot(g.x - x, g.z - z) < .55)) return [x, z]; } };
  const versObjet = g => { let m, d = 1.6; for (const [x, z, r] of obstacles) { const e = Math.hypot(x - g.x, z - g.z); if (r > .3 && e < d) { d = e; m = [x, z]; } } if (m) { g.dx = m[0] - g.x; g.dz = m[1] - g.z; } };
  const partir = g => {
    const p = g.piece; if (hasard() < .45) { const issues = portes.filter(o => o.de === p && o.vers !== PALIER && degage(g.x, g.z, ...o.a)); const o = issues[Math.floor(hasard() * issues.length)]; if (o) { g.file = [o.a, o.b]; g.piece = o.vers; g.but = g.file.shift(); return; } }
    for (let k = 0; k < 6; k++) { const q = place(p); if (q && degage(g.x, g.z, ...q)) { g.but = q; g.file = []; return; } } g.pause = 1 + hasard() * 2;
  };
  let nAllure = 0; const allure = () => (nAllure = nAllure + 1) % ORATEUR;
  const ajouter = o => { if (gens.length < MAX) gens.push({ dx: 0, dz: 1, t: hasard() * 9, pause: hasard() * 6, allure: allure(), v: .55 + hasard() * .3, ...o }); };
  const promeneur = p => { const q = place(p); if (q) { const g = { x: q[0], z: q[1], piece: p, role: 'marche' }; versObjet(g); ajouter(g); } };
  const duo = p => { const q = place(p); if (!q) return; const a = hasard() * 6.3, n = hasard() < .4 ? 3 : 2; for (let i = 0; i < n; i++) { const b = a + i * 6.283 / n, x = q[0] + Math.cos(b) * .42, z = q[1] + Math.sin(b) * .42; if (dedans(x, z) === p) ajouter({ x, z, dx: q[0] - x, dz: q[1] - z, role: 'parle', piece: p }); } obstacles.push([...q, .75]); };
  // Défilé : une boucle par les portes du plan. Trajet d'Amine (26 déc. 2026) : le couloir jusqu'à Casbah, pose devant les photographes, on tourne vers Emir Abdelkader, puis DjazairIA, Zighoud, et retour au couloir.
  let horloge = 0; const SCENES_PRISES = new Set(), mobiles = [], BOUCLE = [[14.92, 7.15], [2.76, 7.15], [2.76, .97], [14.92, .97]], ALLANT = .85, POSE = 1.6;
  const cotes = BOUCLE.map(([x, z], i) => { const [u, v] = BOUCLE[(i + 1) % 4], l = Math.hypot(u - x, v - z); return { x, z, l, dx: (u - x) / l, dz: (v - z) / l }; }), TOUR = cotes.reduce((t, c) => t + c.l, 0) / ALLANT + POSE;
  const defiler = g => {
    let t = (horloge + g.rang * TOUR / MANNEQUINS) % TOUR; g.fixe = false;
    for (const [i, c] of cotes.entries()) {
      if (i === 1) { if (t < POSE) { g.x = c.x; g.z = c.z; g.dx = -1; g.dz = t > .9 ? .8 : .1; g.fixe = true; return; } t -= POSE; }
      const d = t * ALLANT; if (d < c.l) { g.x = c.x + c.dx * d; g.z = c.z + c.dz * d; g.dx = c.dx; g.dz = c.dz; return; } t -= c.l / ALLANT;
    }
  };
  // Le trajet d'une pièce à l'autre, porte par porte
  const trajet = (de, vers) => { const vus = new Map([[de, []]]), file = [de]; while (file.length) { const p = file.shift(); if (p === vers) return vus.get(p); for (const o of portes) if (o.de === p && !vus.has(o.vers)) { vus.set(o.vers, [...vus.get(p), o.a, o.b]); file.push(o.vers); } } return null; };
  // Un tour d'ascenseur : montée avec des visiteurs, sortie vers les salles, entrée de ceux qui repartent, passage à l'étage du dessus, descente
  const CYCLE = 25, douce = k => k * k * (3 - 2 * k); let tourAsc = 0, etape = 0, defileEnCours = false;
  const ascenseur = dt => {
    tourAsc += dt; const t = tourAsc % CYCLE, { bas, haut } = ASC; ASC.y = t < 5 ? bas * (1 - douce(t / 5)) : t < 14 ? 0 : t < 17 ? haut * douce((t - 14) / 3) : t < 18 ? haut : t < 24 ? haut + (bas - haut) * douce((t - 18) / 6) : bas; cabine.position.y = ASC.y;
    const cases = [[-.36, -.2], [.36, -.15], [0, .3]], e = t < 5 ? 0 : t < 10.5 ? 1 : t < 14 ? 2 : 3; for (const g of gens) if (g.role === 'monte') g.y = ASC.y + .02;
    if (e === etape) return; etape = e;
    if (e === 0) { // en bas : les partants quittent la scène, trois visiteurs montent, trois autres se dirigent vers la sortie
      gens = gens.filter(g => !(g.role === 'monte' && g.part)); if (gens.length > MAX - 4) return;
      for (const [x, z] of cases) ajouter({ x: ASC.x + x, z: ASC.z + z, y: ASC.y, dx: 0, dz: -1, role: 'monte', piece: PALIER });
      const loin = g => g.piece?.disposition === 'hall' ? 0 : g.piece ? Math.hypot(g.x - ASC.x, g.z - ASC.z) : 99;
      gens.filter(g => (g.role === 'marche' && !g.but || g.regarde) && !g.part && loin(g) < 14).sort((p, q) => loin(p) - loin(q)).slice(0, 3).forEach((g, i) => { const f = trajet(g.piece, PALIER); if (!f) return; g.role = 'marche'; g.regarde = false; g.part = true; g.pause = 0; g.fin = [0, 1]; g.file = [...f, [ASC.x - .85 + i * .3 - .1, PALIER.z + 1.1 + i * .42]]; g.but = g.file.shift(); });
    }
    if (e === 1) gens.filter(g => g.role === 'monte').forEach((g, i) => { // en haut : ils sortent, entrent dans l'incubateur et se répartissent
      const salles = pieces.filter(p => p.nom && (!SCENES_PRISES.has(p.id))), but = defileEnCours ? pieces.find(p => p.disposition === 'hall') : salles[Math.floor(hasard() * salles.length)], f = trajet(PALIER, but);
      g.role = 'marche'; g.y = 0; g.pause = i * .7 + .1; g.piece = but; g.file = [[ASC.x + .35, PALIER.z + PALIER.p - .3], ...f, ...(defileEnCours ? [[15.85, 6.45 + i * .8]] : [place(but)].filter(Boolean))]; g.but = g.file.shift(); if (defileEnCours) { g.fin = [-1, 0]; g.regarde = true; }
    });
    if (e === 2) gens.filter(g => g.part && g.role === 'attend').slice(0, 3).forEach((g, i) => { g.role = 'marche'; g.fin = 'cabine'; g.file = [[ASC.x + cases[i][0], ASC.z + cases[i][1]]]; g.but = [ASC.x, PALIER.z + PALIER.p - .25]; });
  };
  // Passants de l'accueil : du métro et du parking jusqu'à la porte, et retour
  const longueurs = TRAJETS.map(t => t.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - t[i][0], z - t[i][1]), 0));
  const passer = g => {
    const t = TRAJETS[g.route], long = longueurs[g.route]; let d = (g.depart + horloge * g.v) % (2 * long), sens = 1; if (d > long) { d = 2 * long - d; sens = -1; }
    for (let i = 1; i < t.length; i++) { const [a, b] = t[i - 1], [c, e] = t[i], n = Math.hypot(c - a, e - b); if (d <= n || i === t.length - 1) { const k = Math.min(1, d / n); g.dx = (c - a) / n * sens; g.dz = (e - b) / n * sens; g.x = a + (c - a) * k + g.dz * .16; g.z = b + (e - b) * k - g.dx * .16; return; } d -= n; }
  };
  const avancer = dt => {
    horloge += dt; for (const f of toujours) f(horloge); for (const f of mobiles) f(horloge); ascenseur(dt);
    for (const g of gens) {
      g.t += dt; if (g.role === 'defile') { defiler(g); continue; } if (g.role === 'passant') { passer(g); continue; } if (g.role !== 'marche') continue;
      if (g.pause > 0) { g.pause -= dt; continue; }
      if (!g.but) { partir(g); if (!g.but) continue; }
      const ex = g.but[0] - g.x, ez = g.but[1] - g.z, d = Math.hypot(ex, ez), pas = g.v * dt;
      if (d <= pas) { g.x = g.but[0]; g.z = g.but[1]; g.but = g.file.shift(); if (!g.but && g.fin) { g.role = g.fin === 'cabine' ? 'monte' : 'attend'; [g.dx, g.dz] = g.fin === 'cabine' ? [0, -1] : g.fin; g.fin = null; } else if (!g.but) { if (hasard() < .75) { g.pause = 2 + hasard() * 6; versObjet(g); } } }
      else { g.dx = ex; g.dz = ez; g.x += ex / d * pas; g.z += ez / d * pas; }
    }
  };
  const poserGens = () => {
    const sa = Math.sin(vue.a), ca = Math.cos(vue.a), incl = Math.max(0, vue.h - .95), et = Math.min(1.3, 1 / Math.max(.6, Math.cos(vue.h - incl)));
    matGens.uniforms.droite.value.set(ca, 0, -sa); matGens.uniforms.haut.value.set(-sa * Math.sin(incl) * et, Math.cos(incl) * et, -ca * Math.sin(incl) * et);
    gens.forEach((g, i) => {
      const l = Math.hypot(g.dx, g.dz) || 1, face = (g.dx * sa + g.dz * ca) / l, lat = (g.dx * ca - g.dz * sa) / l, dos = face < -.35, cote = Math.abs(lat) > .8, marche = g.role === 'marche' && !(g.pause > 0) && g.but, f = Math.floor(g.t * 6) % 4; let k;
      if (g.role === 'assis') k = cote ? 13 : dos ? 10 : 9;
      else if (g.role === 'filme' || g.role === 'monte' || g.role === 'attend') k = cote ? 6 : dos ? 3 : 0;
      else if (marche || g.role === 'passant' || g.role === 'defile' && !g.fixe) k = cote ? [6, 7, 6, 8][f] : (dos ? 3 : 0) + [0, 1, 0, 2][f];
      else if (g.role === 'parle') k = Math.sin(g.t * .9) > .1 && f % 2 ? (dos ? 3 : 11) : cote ? 6 : dos ? 3 : 0;
      else if (g.role === 'presente') k = Math.floor(g.t * 1.4) % 3 ? 12 : 11;
      else k = cote ? 6 : dos ? 3 : 0;
      lieu.setXYZ(i, g.x, g.role === 'monte' ? g.y : g.role === 'passant' ? SOL + .06 : g.role === 'assis' ? .16 : g.role === 'defile' ? .06 : .02, g.z); dessin.setXYZ(i, k, g.allure, lat < 0 ? -1 : 1);
    });
    foule.count = gens.length; lieu.needsUpdate = dessin.needsUpdate = true;
  };

  // Ambiances. En « réunion », un siège dessiné = une place annoncée.
  const meubles = () => {
    const l = lot(), pris = [], sieges = [], cadres = [];
    const chaise = (x, z, t = 0) => { const s = Math.sin(t), c = Math.cos(t); sieges.push([x, z, -s, -c]); l.pose('boite', C.siege, x, .45, z, .42, .08, .42, t); l.pose('boite', C.bois, x + s * .2, .72, z + c * .2, .4, .36, .05, t); for (const [i, j] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) l.pose('boite', C.bois, x + i * c + j * s, .21, z - i * s + j * c, .04, .42, .04, t); };
    const table = (x, z, w, d) => { l.pose('boite', '#FFFFFF', x, .74, z, w, .05, d); for (const i of [-1, 1]) for (const j of [-1, 1]) l.pose('boite', C.bois, x + i * (w / 2 - .06), .36, z + j * (d / 2 - .06), .06, .72, .06); pris.push([x, z, Math.hypot(w, d) / 2]); };
    const mange = (x, z) => { l.pose('rond', C.blanc, x, .55, z, .62, 1.1, .62); l.pose('rond', C.foret, x, 1.11, z, .72, .04, .72); l.pose('rond', C.orange, x, 1.2, z, .1, .16, .1); pris.push([x, z, .5]); };
    const buffet = p => { const x = p.x + p.l - 1.65, z = p.z + .45, vert = '#3F5650'; l.pose('boite', vert, x, .45, z, 2.9, .9, .6); l.pose('boite', C.nuit, x, .92, z, 2.94, .05, .64); l.pose('boite', vert, x + .35, .5, z + 1.45, 2.2, 1, .5); l.pose('boite', C.nuit, x + .35, 1.02, z + 1.45, 2.26, .05, .56); for (let i = 0; i < 5; i++) l.pose('rond', i % 2 ? C.orange : C.menthe, x - .45 + i * .4, 1.09, z + 1.45, .28, .08, .28); pris.push([x - .8, z + .7, 1.1], [x + .3, z + .7, 1.1], [x + 1, z + .7, 1.1]); };
    // Appareil photo, caméra sur rails, clap et lueurs d'appareils : le petit matériel du défilé et du tournage
    const extra = new T.Group(), equipe = [], boite = (g, c, x, y, z, a, b, d) => { const n = new T.Mesh(FORMES.boite, new T.MeshLambertMaterial({ color: c })); n.position.set(x, y, z); n.scale.set(a, b, d); g.add(n); return n; };
    const appareil = (x, y, z) => { l.pose('boite', C.nuit, x, y, z, .24, .16, .1); l.pose('boite', '#6B7772', x, y, z - .09, .1, .1, .1); };
    const chariot = (x, z, op) => {
      const g = new T.Group(); boite(g, '#6B7772', 0, .13, 0, .7, .08, .56); for (const [i, j] of [[-.2, .15], [.2, .15], [0, -.2]]) boite(g, C.nuit, i, .6, j, .05, .95, .05); boite(g, C.nuit, 0, 1.18, 0, .3, .3, .56); boite(g, '#6B7772', 0, 1.2, -.38, .2, .2, .22); boite(g, C.orange, 0, 1.38, .1, .1, .1, .3); boite(g, '#D52B1E', .16, 1.28, .2, .03, .06, .06);
      g.position.set(x, 0, z); extra.add(g); mobiles.push(t => { const d = Math.sin(t * .4) * 1.15; g.position.x = x + d; op.x = x + d; });
    };
    const clap = (x, y, z) => {
      const g = new T.Group(); boite(g, C.nuit, 0, 0, 0, .42, .28, .04); boite(g, '#F8F9F5', 0, -.02, .025, .34, .03, .01); const h = new T.Group(); h.position.set(-.21, .16, 0); for (let i = 0; i < 6; i++) boite(h, i % 2 ? '#F8F9F5' : C.nuit, .035 + i * .07, .03, 0, .07, .06, .05); g.add(h);
      g.position.set(x, y, z); h.rotation.z = .45; extra.add(g); mobiles.push(t => { const k = t % 7; h.rotation.z = k < .25 ? .45 * (1 - k / .25) : k < 1.2 ? 0 : Math.min(.45, (k - 1.2) * .5); });
    };
    // Lueurs douces, jamais plus d'une toutes les deux secondes : aucun clignotement rapide
    const lueurs = l3 => l3.forEach(([x, y, z], i) => { const n = new T.Mesh(FORMES.boule, new T.MeshBasicMaterial({ color: '#FFFBE8', transparent: true, opacity: 0, depthWrite: false })); n.position.set(x, y, z); extra.add(n); mobiles.push(t => { const k = (t + i * 2.3) % 6.9; n.material.opacity = k < 1 ? Math.sin(k * Math.PI) * .7 : 0; n.visible = k < 1; n.scale.setScalar(.3 + k * .5); }); n.visible = false; });
    return { l, chaise, table, mange, buffet, pris, sieges, cadres, extra, equipe, appareil, chariot, clap, lueurs };
  };
  const AMBIANCES = {
    reunion: (m, sauf) => {
      for (const p of pieces) {
        if (p.id === sauf) continue;
        const cx = p.x + p.l / 2, cz = p.z + p.p / 2;
        if (p.disposition === 'rangees') { const col = p.l < 8 ? 9 : 10, e = p.l < 8 ? .58 : .66; for (let i = 0; i < p.places; i++) m.chaise(cx + (i % col - (col - 1) / 2) * e + (i % col < col / 2 ? -.15 : .15), p.z + 1.75 + Math.floor(i / col) * .82, 0); m.l.pose('boite', '#FFFFFF', cx, 1.05, p.z + .3, 2.4, 1.2, .06); }
        if (p.disposition === 'u') { const n = p.places, fond = n % 2 ? 7 : p.l < 5.5 ? 4 : 6, cote = (n - fond) / 2, pas = Math.min(.62, (p.p - 1.7) / cote), larg = fond * .6, z0 = cz - cote * pas / 2 - .35; for (let i = 0; i < cote; i++) for (const s of [-1, 1]) m.chaise(cx + s * (larg / 2 + .5), z0 + (i + .5) * pas, s * Math.PI / 2); for (const s of [-1, 1]) m.table(cx + s * (larg / 2 - .1), cz - .35, .7, cote * pas); m.table(cx, z0 + cote * pas + .2, larg + .5, .7); for (let i = 0; i < fond; i++) m.chaise(cx + (i - (fond - 1) / 2) * .6, z0 + cote * pas + .85, 0); }
        if (p.disposition === 'ilots') { let reste = p.places; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + i * 1.4 - .15, z = cz + j * 1.25 - .1; m.table(x, z, 1.4, .7); for (const [a, d, t] of [[-.35, .6, 0], [.35, .6, 0], [-.35, -.6, Math.PI], [.35, -.6, Math.PI]]) if (reste-- > 0) m.chaise(x + a, z + d, t); } }
        if (p.disposition === 'table') { m.table(cx, cz, 1.1, 2.4); for (let i = 0; i < p.places; i++) m.chaise(cx + (i % 2 ? .85 : -.85), cz + (Math.floor(i / 2) - 1) * .75, i % 2 ? Math.PI / 2 : -Math.PI / 2); }
        if (p.disposition === 'buffet') { m.buffet(p); m.mange(cx - .9, cz + 1.4); m.mange(cx + 1, cz + 1.4); }
      }
    },
    reception: (m, sauf) => {
      pieces.forEach(p => {
        if (p.id === sauf) return;
        if (p.disposition === 'buffet') m.buffet(p);
        if (p.nom && p.disposition !== 'buffet') { const n = p.l > 9 ? 4 : p.l > 8 ? 3 : p.l > 5 ? 2 : 1; for (let i = 0; i < n; i++) m.mange(p.x + p.l * (i + 1) / (n + 1) - (n === 1 ? .5 : 0), p.z + p.p * (i % 2 ? .66 : .36)); }
      });
    },
    exposition: m => {
      let i = 3;
      pieces.forEach(p => {
        if (p.disposition === 'buffet') m.buffet(p);
        else if (p.nom) { const n = p.l > 9 ? 3 : p.l > 5 ? 2 : 1; for (let j = 0; j < n; j++) { const x = p.x + p.l * (j + 1) / (n + 1), z = p.z + p.p * .48; m.l.pose('boite', C.blanc, x, .85, z, .14, 1.7, 2.2); m.pris.push([x, z - .7, .5], [x, z + .7, .5], [x, z, .5]); for (const s of [-1, 1]) for (const d of [-.52, .52]) m.cadres.push([x + s * .085, z + d, [s, 0], i++]); } }
      });
    },
    // Défilé de mode (Amine, 26 déc. 2026) : dans le couloir, public assis de chaque côté, puis de salle en salle par les portes communicantes du plan
    defile: m => {
      AMBIANCES.reception(m, 'zighoud'); m.mange(15.75, 3.9);
      const pose = m.l.pose, [[xb, zb], [xa], [, zh]] = BOUCLE, mx = (xa + xb) / 2, mz = (zb + zh) / 2, tapis = (x, z, l, p) => { pose('boite', C.nuit, x, .02, z, l, .03, p); pose('boite', C.blanc, x, .035, z, l - .12, .03, p - .12); };
      tapis(mx, zb, xb - xa + .9, .94); tapis(mx, zh, xb - xa + .74, .74); for (const x of [xa, xb]) tapis(x, mz, .74, zb - zh + .5);
      for (let i = 0; i < 12; i++) { const x = 7.95 + i * .56; if (Math.abs(x - 10.9) > .62) m.chaise(x, zb - .98, Math.PI); if (x < 14.1) m.chaise(x, zb + .98, 0); pose('rond', C.orange, x + .28, .06, zb - .55, .1, .08, .1); pose('rond', C.orange, x + .28, .06, zb + .55, .1, .08, .1); }
      for (const s of [-1, 1]) pose('boite', C.nuit, 14.35, 1.15, zb + s * .62, .1, 2.3, .1); pose('boite', C.nuit, 14.35, 2.3, zb, .14, .12, 1.34); for (const d of [-.35, 0, .35]) pose('boite', C.orange, 14.28, 2.18, zb + d, .2, .16, .2);
      const eclat = []; for (const d of [-.62, 0, .62]) { m.equipe.push({ x: 1.72, z: zb + .1 + d, dx: 1, dz: -d * .5 }); m.appareil(2, 1.05, zb + .1 + d); eclat.push([2.06, 1.12, zb + .1 + d]); }
      m.lueurs(eclat); cotes.forEach(c => { for (let d = 0; d < c.l; d += .5) m.pris.push([c.x + c.dx * d, c.z + c.dz * d, .5]); });
    },
    // Plateau de tournage dans Sefar, une journée normale autour : fond vert, projecteurs, caméra sur rails, perche, clap et retour image
    tournage: m => {
      AMBIANCES.reunion(m, 'sefar');
      const p = pieces.find(q => q.id === 'sefar'), x = p.x + p.l / 2, z = p.z + .55, pose = m.l.pose;
      pose('boite', C.menthe, x, 1.05, z, 3.6, 2.1, .06); pose('boite', C.menthe, x, .03, z + .95, 3.6, .03, 1.9); for (const s of [-1, 1]) pose('boite', C.nuit, x + s * 1.84, 1.1, z, .07, 2.2, .07);
      m.chaise(x - .6, z + 1.05, Math.PI - .25); m.chaise(x + .6, z + 1.05, Math.PI + .25); pose('rond', C.foret, x, .25, z + 1.25, .42, .5, .42); pose('rond', C.orange, x, .56, z + 1.25, .1, .14, .1);
      for (const s of [-1, 1]) { const lx = x + s * 2.35, lz = z + 1.9; pose('boite', C.nuit, lx, .95, lz, .06, 1.9, .06); for (const t of [0, 1.05, 2.1]) pose('boite', C.nuit, lx, .06, lz, .7, .05, .05, t); pose('boite', C.nuit, lx, 1.9, lz, .72, .62, .2, -s * .7); pose('boite', '#FFF3D0', lx - s * .1, 1.9, lz - .12, .64, .54, .12, -s * .7); m.pris.push([lx, lz, .5]); }
      const zr = z + 3.5; for (const d of [-.22, .22]) pose('boite', '#8FA39C', x, .05, zr + d, 3.6, .06, .06); for (let i = 0; i < 9; i++) pose('boite', C.bois, x - 1.7 + i * .425, .025, zr, .1, .05, .62);
      m.pris.push([x - 1.2, zr, .7], [x, zr, .8], [x + 1.2, zr, .7], [x, z + 1.2, 1.9]);
      const op = { x, z: zr + .62, dx: 0, dz: -1, role: 'filme' }; m.equipe.push(op); m.chariot(x, zr, op);
      const bx = x - 1.75, bz = z + 2.35; m.equipe.push({ x: bx, z: bz, dx: 1, dz: -.8, role: 'presente' }); pose('boite', C.nuit, bx + .75, 1.72, bz - .5, 1.75, .05, .05, .58); pose('boite', '#6B7772', bx + 1.45, 1.62, bz - .96, .3, .14, .14, .58); // perche
      const cx = x + 1.5, cz = z + 2.45; m.equipe.push({ x: cx, z: cz, dx: -.6, dz: -1, role: 'debout' }); m.clap(cx - .3, .95, cz - .12);
      const tx = x + 1.7, tz = zr + 1.5; m.table(tx, tz, 1.3, .6); pose('boite', C.nuit, tx - .25, 1.02, tz, .56, .36, .05); pose('boite', C.menthe, tx - .25, 1.02, tz + .03, .48, .28, .02); m.chaise(tx - .25, tz + .62, 0); m.chaise(tx + .4, tz + .62, 0);
      m.equipe.push({ x: x - 1.6, z: zr + 1.3, dx: .6, dz: -1, role: 'debout' }, { x: x - 2.1, z: zr + 1.45, dx: .8, dz: -1, role: 'debout' });
    },
  };
  // Hackathon (Amine, 27 déc. 2026) : conférences dans Sefar, équipes de trois ou quatre autour des tables dans les autres salles : cinq dans Emir Abdelkader et Casbah, quatre dans DjazairIA, deux dans Zighoud (8 places). Jamais plus que les places annoncées
  AMBIANCES.hackathon = m => {
    const pose = m.l.pose, ECRANS = [C.menthe, C.orange, '#8ED0E4', '#F8F9F5']; let equipe = 0;
    const poste = (x, z, vers, c) => { pose('boite', '#6B7772', x, .775, z + vers * .16, .3, .02, .2); pose('boite', '#6B7772', x, .88, z + vers * .05, .3, .2, .02); pose('boite', c, x, .885, z + vers * .065, .26, .15, .01); };
    for (const p of pieces) {
      const cx = p.x + p.l / 2, cz = p.z + p.p / 2;
      if (p.id === 'sefar') { // estrade, écran, pupitre et public
        pose('boite', C.bois, cx, .1, p.z + .85, 4.4, .2, 1.3); pose('boite', C.nuit, cx - .5, 1.2, p.z + .2, 2.7, 1.45, .06); pose('boite', C.foret, cx - .5, 1.2, p.z + .24, 2.56, 1.3, .02); pose('boite', C.menthe, cx - 1, 1.45, p.z + .26, 1.1, .14, .02); pose('boite', '#F8F9F5', cx - .75, 1.15, p.z + .26, 1.6, .08, .02); pose('boite', '#F8F9F5', cx - .95, .95, p.z + .26, 1.2, .08, .02);
        pose('boite', C.orange, cx + 1.75, .62, p.z + 1, .5, .85, .36); m.pris.push([cx, p.z + .8, 2.2]);
        for (let i = 0; i < p.places; i++) m.chaise(cx + (i % 9 - 4) * .58 + (i % 9 < 4.5 ? -.15 : .15), p.z + 2.25 + Math.floor(i / 9) * .76, 0);
      }
      const rangs = { emir: [3, 2], casbah: [2, 1, 2], djazairia: [2, 2], zighoud: [1, 1] }[p.id]; if (rangs) { // tables par rangée
        const nz = rangs.length, px = Math.min(2.15, (p.l - .5) / Math.max(...rangs)), pz = Math.min(2.6, (p.p - .5) / nz); let reste = p.places;
        for (let j = 0; j < nz; j++) for (let i = 0, nx = rangs[j]; i < nx; i++) {
          const x = cx + (i - (nx - 1) / 2) * px, z = cz + (j - (nz - 1) / 2) * pz, debout = equipe % 3 === 1, trois = equipe % 3 === 2; equipe++; m.table(x, z, 1.2, .72);
          const places = [[-.32, .62, 0], [.32, .62, 0], [-.32, -.62, Math.PI], ...(debout || trois ? [] : [[.32, -.62, Math.PI]])];
          for (const [a, b, t] of places) if (reste-- > 0) { m.chaise(x + a, z + b, t); poste(x + a, z + Math.sign(b) * .08, Math.sign(b), ECRANS[(equipe + (a > 0)) % 4]); }
          if (debout && reste-- > 0) { m.equipe.push({ x: x + .34, z: z - .62, dx: -.4, dz: 1, role: 'parle' }); }
          for (let k = 0; k < 3; k++) pose('boite', ['#E8C547', C.orange, C.menthe][k], x - .1 + k * .12, .772, z + .02 * k, .09, .01, .09);
        }
      }
      if (p.disposition === 'buffet') { m.buffet(p); m.mange(cx - .9, cz + 1.4); m.mange(cx + 1, cz + 1.4); }
    }
  };
  // Le défilé et le tournage occupent une partie de l'espace : le plan s'en approche
  const SCENES = { defile: 'hall', tournage: 'sefar' }, CADRE = { x: 3.4, z: .2, l: 12.8, p: 8.8 };
  // Qui fait quoi selon l'ambiance
  const peupler = (nom, m) => {
    gens = []; graine = 7; nAllure = 0; obstacles = [...m.pris]; const orateur = ORATEUR;
    const orateurs = nom === 'hackathon' ? [['sefar', .56, 0]] : nom === 'reunion' ? [['sefar', .72, .9], ['emir', .5, .14], ['casbah', .5, .12]] : nom === 'tournage' ? [['emir', .5, .14], ['casbah', .5, .12]] : nom === 'reception' ? [['emir', .5, .16]] : [];
    for (const [id, u, v] of orateurs) { const p = pieces.find(q => q.id === id), z = id === 'sefar' ? p.z + .95 : p.z + p.p * v; ajouter({ x: p.x + p.l * u, z, role: 'presente', piece: p, ...(id === (nom === 'reunion' || nom === 'hackathon' ? 'sefar' : 'emir') && { allure: orateur }) }); obstacles.push([p.x + p.l * u, z, .6]); }
    const salle = SCENES[nom]; SCENES_PRISES.clear(); if (salle) SCENES_PRISES.add(salle); defileEnCours = nom === 'defile'; tourAsc = 0; etape = 3; ASC.y = ASC.bas;
    for (const o of m.equipe) { const g = { piece: dedans(o.x, o.z), role: 'filme', ...o }; ajouter(g); obstacles.push([o.x, o.z, .45]); if (o.role === 'filme') { const vrai = gens[gens.length - 1]; Object.defineProperty(vrai, 'x', { get: () => o.x }); } }
    if (acces) acces.visible = !SEUL && nom !== 'hackathon';
    if (!SEUL && nom !== 'hackathon') TRAJETS.forEach((t, route) => { for (let i = 0; i < 4; i++) { ajouter({ x: 0, z: 0, role: 'passant', route, depart: longueurs[route] * i / 2, v: .7 + i * .06 }); passer(gens[gens.length - 1]); } });
    if (nom === 'defile') for (let i = 0; i < MANNEQUINS; i++) { ajouter({ x: 0, z: 0, role: 'defile', rang: i, allure: ORATEUR + 1 + i % TENUES }); defiler(gens[gens.length - 1]); }
    for (const [x, z, dx, dz] of m.sieges) { const q = dedans(x, z); if (nom === 'hackathon' && q?.disposition !== 'bureau' || hasard() < (q?.disposition === 'bureau' ? .5 : q?.id === salle ? .97 : .68)) ajouter({ x: x + dx * .04, z: z + dz * .04, dx, dz, role: 'assis' }); obstacles.push([x, z, .34]); }
    for (const p of pieces) {
      const hall = p.disposition === 'hall', s = p.l * p.p; if (!p.nom && !hall || p.id === salle) continue;
      const [d, n] = nom === 'hackathon' ? [hall ? 2 : 0, hall ? 3 : p.disposition === 'buffet' ? 4 : p.id === 'sefar' ? 0 : 1] : nom === 'reunion' || nom === 'tournage' ? [hall ? 2 : 0, hall ? 4 : p.disposition === 'buffet' ? 3 : 0] : nom === 'reception' || nom === 'defile' ? [Math.round(s / 16), Math.max(2, Math.round(s / 9))] : [hall ? 1 : Math.round(s / 34), Math.max(2, Math.round(s / 9))];
      for (let i = 0; i < d; i++) duo(p); for (let i = 0; i < n; i++) promeneur(p);
    }
  };
  let decor, toiles, extra;
  const ambiance = nom => {
    if (decor) { scene.remove(decor); decor.children.forEach(m => m.dispose()); }
    if (extra) { scene.remove(extra); extra.traverse(n => n.material?.dispose()); } mobiles.length = 0;
    const m = meubles(); for (const p of pieces) if (p.disposition === 'bureau') { const x = p.x + p.l / 2, z = p.z + p.p / 2; m.table(x, z, 1.8, .8); m.chaise(x, z + .7, 0); m.chaise(x, z - .7, Math.PI); } AMBIANCES[nom](m); decor = m.l.groupe(); scene.add(decor); scene.add(extra = m.extra); extra.traverse(n => n.castShadow = n.isMesh && !n.material.transparent);
    if (toiles) { scene.remove(toiles); toiles.geometry.dispose(); toiles = null; } if (m.cadres.length) scene.add(toiles = accrocher(m.cadres, .95, 1)); peupler(nom, m); if (calme) { cabine.position.y = 0; } else ascenseur(.01); mobiles.forEach(f => f(horloge));
    zone.querySelectorAll('[data-ambiance]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ambiance === nom)); rendu.shadowMap.needsUpdate = true; dessiner();
  };

  // Caméra : elle vise tout l'espace ou une pièce
  let tour = QUARTIER && !calme, serre = SEUL; // serre : tout l'espace, sans le quartier
  const vue = { x: 0, z: 0, d: 40, a: 0, h: 0 }; let but = { ...vue }, choix = '', scenique = '', zoom = 1, base, attente = 0, L = 1, H = 1;
  const angle = () => L > H * 1.1 ? -1.12 : -.3; // écran large : l'espace s'étire dans la largeur
  const cadrer = () => {
    const p = scenique === 'defile' ? CADRE : pieces.find(q => q.id === choix) || LIEUX[choix], large = L > H * 1.1, demi = p ? Math.max(p.l, p.p) * (LIEUX[choix] ? 1.15 : .78) : QUARTIER ? (serre ? (SEUL ? (large ? 13.4 : 12) : large ? 18.4 : 14.6) : large ? 23.2 : 20) : Math.hypot(X, Z) / 2 * (large ? 1.04 : .9);
    const tan = Math.tan(camera.fov * Math.PI / 360), d = Math.max(demi / (tan * camera.aspect), demi * .82 / tan);
    but.x = p ? p.x + p.l / 2 : X / 2; but.z = p ? p.z + p.p / 2 : Z / 2 + (L > H * 1.1 ? -.5 : .8); if (!p && QUARTIER) { but.x = SEUL ? X / 2 : serre ? large ? 9.4 : 8.2 : large ? 2.8 : 6.8; but.z = SEUL ? Z / 2 : serre ? large ? 13.6 : 13.4 : large ? 7 : 5.6; } but.d = d / zoom; base = { x: but.x, z: but.z, d };
  };
  const etiquettes = [...scene3d.querySelectorAll('.plan-nom')], v3 = new T.Vector3();
  const peindre = () => {
    attente = 0; let bouge = false;
    for (const k in vue) { const e = but[k] - vue[k]; if (Math.abs(e) > .002 && !calme) { vue[k] += e * (tour ? .06 : .14); bouge = true; } else vue[k] = but[k]; }
    camera.position.set(vue.x + vue.d * Math.sin(vue.a) * Math.cos(vue.h), vue.d * Math.sin(vue.h), vue.z + vue.d * Math.cos(vue.a) * Math.cos(vue.h));
    camera.lookAt(vue.x, 0, vue.z); poserGens(); rendu.render(scene, camera);
    for (const n of etiquettes) { if (n.classList.contains('venue')) n.style.visibility = serre ? 'hidden' : ''; const p = pieces.find(q => q.id === n.dataset.piece) || LIEUX[n.dataset.piece]; if (n.classList.contains('asc')) v3.set(ASC.x, 4.6, ASC.z + .8); else v3.set(p ? p.x + p.l / 2 : X / 2, p ? p.y ?? 1.75 : MER.y, p ? p.z + p.p / 2 : MER.z - 5.2); v3.project(camera); let gx = (v3.x + 1) / 2 * L; if (n.classList.contains('venue') && gx > -60 && gx < L + 60) gx = Math.max(n.offsetWidth / 2 + 6, Math.min(gx, L - n.offsetWidth / 2 - 6)); if (gx < L && n.classList.contains('asc')) gx = Math.min(gx, L - n.offsetWidth / 2 - 8); n.style.transform = `translate(${gx.toFixed(1)}px,${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; }
    if (bouge) dessiner();
  };
  const dessiner = () => { attente ||= requestAnimationFrame(peindre); };
  // Vie : une vingtaine d'images par seconde, seulement quand le plan est à l'écran. Moins si l'appareil peine.
  let visible = false, arret = calme, minuteur = 0, avant = 0, rythme = innerWidth < 760 ? 62 : 45, retard = 0;
  const vivre = () => {
    minuteur = 0; if (!visible || arret || document.hidden) return;
    const t = performance.now(), dt = t - avant; avant = t; retard = retard * .9 + (dt > rythme * 1.9 ? .1 : 0); if (retard > .6 && rythme < 130) { rythme *= 1.4; retard = 0; }
    avancer(Math.min(dt, 200) / 1000); tourner(Math.min(dt, 200) / 1000); dessiner(); minuteur = setTimeout(vivre, rythme);
  };
  // Les ambiances se suivent toutes seules, dans l'ordre des boutons, tant que le plan est à l'écran. Dès que le visiteur choisit, tourne ou zoome, il garde la main.
  const boutons = [...zone.querySelectorAll('[data-ambiance]')]; let passe = 0;
  const jouer = a => { const avant = scenique; ambiance(a); if (SCENES[a] || avant || serre || a === 'hackathon') choisir(a === 'tournage' ? SCENES[a] : '', SCENES[a] ? a : ''); };
  // Parcours d'Amine (27 déc. 2026, 1 h 40 UTC) : plan large avec le parking et le métro, tout l'espace, les salles une par une, puis le hackathon vu dans tout l'espace. Chaque plan : durée en secondes, sujet. Le défilé et le tournage ont déjà leur cadrage.
  const PRISES = { reception: [...(SEUL ? [] : [[3.5, 'quartier']]), [4, 'espace'], [5, 'emir']], exposition: [[4.5, 'djazairia'], [5, 'casbah']], reunion: [[4.5, 'zighoud'], [5, 'sefar']], hackathon: [[10, 'espace']], defile: [[12]], tournage: [[8]] };
  const approcher = nom => {
    let t = passe, k = 0; const l = PRISES[nom]; while (k < l.length - 1 && t >= l[k][0]) t -= l[k++][0];
    const [duree, sujet] = l[k], part = t / duree; if (!sujet) return; scene3d.dataset.prise = sujet;
    if (sujet === 'quartier' || sujet === 'espace') { serre = SEUL || sujet === 'espace'; zoom = serre ? 1 + .08 * part : 1; cadrer(); }
    else {
      const p = pieces.find(q => q.id === sujet), tan = Math.tan(camera.fov * Math.PI / 360), demi = Math.max(p.l, p.p) * (1.12 - .3 * part);
      but.x = p.x + p.l / 2; but.z = p.z + p.p / 2; but.d = Math.max(demi / (tan * camera.aspect), demi * .82 / tan); zoom = base.d / but.d;
    }
    scene3d.dataset.zoom = zoom.toFixed(2);
  };
  const tourner = dt => {
    if (!tour) return; let i = boutons.findIndex(b => b.getAttribute('aria-pressed') === 'true'); const nom = () => boutons[i].dataset.ambiance, duree = () => PRISES[nom()].reduce((s, [d]) => s + d, 0);
    if ((passe += dt) >= duree()) { passe = 0; i = (i + 1) % boutons.length; jouer(nom()); if (!i) choisir(''); }
    approcher(nom());
    zone.style.setProperty('--avance', (passe / duree()).toFixed(3));
  };
  const finTour = () => { if (tour) { tour = false; delete zone.dataset.tour; } };
  if (tour) zone.dataset.tour = '';
  const relancer = () => { if (!minuteur) { avant = performance.now(); vivre(); } };
  new IntersectionObserver(l => { visible = l[l.length - 1].isIntersecting; relancer(); }).observe(scene3d); document.addEventListener('visibilitychange', relancer);
  const choisir = (id, scene = '') => {
    if (scene || scenique) { but.a = scene ? -.5 : angle(); but.h = scene === 'defile' ? 1.06 : .82; } scenique = scene; choix = id; serre = !id && !scene && (SEUL || zone.querySelector('[data-ambiance=hackathon]')?.getAttribute('aria-pressed') === 'true'); zoom = 1; scene3d.dataset.zoom = 1; cadrer();
    zone.querySelectorAll('[data-piece]').forEach(x => { if (x.matches('button')) x.setAttribute('aria-pressed', x.dataset.piece === id); });
    zone.querySelectorAll('[data-fiche]').forEach(x => x.hidden = x.dataset.fiche !== id); dessiner();
    const nom = id && zone.querySelector(`[data-fiche="${id}"] [data-salle]`)?.dataset.salle; if (nom && !scene) document.dispatchEvent(new CustomEvent('salle-vue', { detail: nom }));
  };

  const toile = rendu.domElement;
  // Zoom : le point du sol visé par la souris reste sous elle ; en reculant, la vue se recentre. Rend faux quand la limite est atteinte.
  const ZOOM = [.7, 4], visee = new T.Raycaster();
  const zoomer = (f, ev) => {
    finTour(); const avant = zoom; zoom = Math.min(ZOOM[1], Math.max(ZOOM[0], zoom * f)); if (Math.abs(zoom - avant) < 1e-4) return false;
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
  toile.addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') doigts.set(ev.pointerId, ev); if (doigts.size === 2) { ecart = distance(); if (prise) prise.total = 99; } if (prise) return; prise = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, total: 0, cote: 0 }; toile.setPointerCapture(ev.pointerId); });
  toile.addEventListener('pointermove', ev => {
    if (doigts.has(ev.pointerId)) doigts.set(ev.pointerId, ev);
    if (doigts.size === 2) { const d = distance(), [a, b] = [...doigts.values()]; if (ecart) zoomer(d / ecart, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); ecart = d; if (prise?.id === ev.pointerId) { prise.x = ev.clientX; prise.y = ev.clientY; } return; }
    if (prise?.id !== ev.pointerId) return; const dx = ev.clientX - prise.x, dy = ev.clientY - prise.y; prise.x = ev.clientX; prise.y = ev.clientY; prise.total += Math.abs(dx) + Math.abs(dy);
    if ((prise.cote += Math.abs(dx)) > 8) finTour(); // un glissé vertical sur téléphone fait seulement défiler la page
    but.a -= dx * .006; if (ev.pointerType !== 'touch') but.h = Math.min(1.5, Math.max(.45, but.h + dy * .005)); dessiner();
  });
  toile.addEventListener('pointercancel', ev => { doigts.delete(ev.pointerId); prise = null; });
  toile.addEventListener('pointerup', ev => {
    doigts.delete(ev.pointerId);
    if (prise?.id !== ev.pointerId) return; const clic = prise.total < 6; prise = null; if (!clic) return; finTour();
    const r = toile.getBoundingClientRect(), rayon = new T.Raycaster(); rayon.setFromCamera(new T.Vector2((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), camera);
    const p = rayon.intersectObjects(sols)[0]?.object.userData.piece; const id = p?.aile || (p?.nom && p.id); choisir(id && id !== choix ? id : '');
  });
  zone.addEventListener('click', ev => {
    const c = ev.target.closest('button'); if (!c) return; const enTour = tour; if (c.dataset.geste !== 'pause') finTour();
    if (c.dataset.ambiance) { if (enTour) choisir(''); jouer(c.dataset.ambiance); }
    if ('piece' in c.dataset) choisir(c.dataset.piece);
    const g = c.dataset.geste; if (!g) return;
    if (g === 'plus' || g === 'moins') zoomer(g === 'plus' ? 1.25 : .8);
    if (g === 'pause') { arret = !arret; c.setAttribute('aria-pressed', arret); relancer(); }
    if (g === 'gauche') but.a -= Math.PI / 6; if (g === 'droite') but.a += Math.PI / 6;
    if (g === 'dessus') { const haut = but.h > 1.3; but.h = haut ? .82 : 1.5; but.a = haut ? angle() : L > H * 1.1 ? -Math.PI / 2 : 0; } dessiner();
  });

  const taille = () => { L = scene3d.clientWidth; H = scene3d.clientHeight; if (!L || !H) return; rendu.setSize(L, H, false); camera.aspect = L / H; camera.updateProjectionMatrix(); cadrer(); dessiner(); };
  scene3d.prepend(toile); taille(); scene3d.dataset.zoom = 1; Object.assign(but, { a: angle(), h: .82 }); Object.assign(vue, but);
  if (!calme) { vue.a -= .5; vue.d *= 1.18; }
  zone.querySelector('[data-geste=pause]').setAttribute('aria-pressed', arret); jouer(boutons[0].dataset.ambiance); zone.classList.add('pret'); new ResizeObserver(taille).observe(scene3d);
};
